"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import {
  createProjectInterview,
  applyGoalValidationToProject,
  applyLearningProfileToProject,
  applySuggestedLearningProjectGoal,
  getLearningProject,
  getProjectInterview,
  saveProjectInterviewAnswers,
  updateProjectInterviewFromServer,
  type ProjectInterview,
} from "@learn2future/database"
import { createSupabaseAiUsageStore } from "@learn2future/database/ai-usage"
import {
  createServerSupabaseClient,
  createServiceSupabaseClient,
} from "@learn2future/database/server"
import { AiRouterError } from "@learn2future/ai/server"
import { executeConfiguredStructuredAiTask } from "@/features/ai/runtime-config"
import { getCurrentAiLocale } from "@/features/ai/locale"

import { fallbackFailureCode, shouldUseDeterministicFallback } from "../ai/deterministic-fallback"
import { projectIdSchema } from "../projects/project.schema"
import { GoalValidationFallbackFactory } from "./goal-validation-fallback.factory"
import { LearningProfileFallbackFactory } from "./learning-profile-fallback.factory"
import { buildGoalValidationInput, buildInterviewSummaryInput } from "./interview.prompts"
import {
  goalValidationOutputSchema,
  interviewAnswersSchema,
  interviewQuestionSchema,
  INTERVIEW_PROMPT_VERSION,
  learningProfileOutputSchema,
  validateInterviewAnswers,
} from "./interview.schemas"
import type { InterviewActionResult } from "./interview.types"
import { toInterviewView } from "./interview.view"

async function getOwnedProject(projectId: string) {
  const parsedId = projectIdSchema.safeParse(projectId)
  if (!parsedId.success) return null

  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: project } = await getLearningProject(supabase, user.id, parsedId.data)
  if (!project) return null
  return { project, supabase, user }
}

function revalidateInterviewPaths(projectId: string) {
  revalidatePath(`/projects/${projectId}`)
  revalidatePath(`/projects/${projectId}/setup`)
  revalidatePath(`/projects/${projectId}/roadmap`)
}

export async function startProjectInterviewAction(
  projectId: string,
): Promise<InterviewActionResult> {
  const context = await getOwnedProject(projectId)
  if (!context) return { status: "error", code: "INTERVIEW_PROJECT_UNAVAILABLE" }

  const { project, supabase, user } = context
  const { data: existing } = await getProjectInterview(supabase, user.id, project.id)
  if (existing && existing.status !== "failed") {
    return { status: "success", interview: toInterviewView(existing), code: "INTERVIEW_QUESTIONS_READY" }
  }

  let interview: ProjectInterview
  try {
    const trustedClient = createServiceSupabaseClient()
    if (existing) {
      const { data, error } = await updateProjectInterviewFromServer(trustedClient, existing.id, {
        status: "pending",
        answers: {},
        validatorResult: {},
        questions: [],
        learningProfile: {},
        completedAt: null,
      })
      if (error || !data) throw new Error("Interview reservation failed")
      interview = data
    } else {
      const { data, error } = await createProjectInterview(trustedClient, {
        projectId: project.id,
        userId: user.id,
        promptVersion: INTERVIEW_PROMPT_VERSION,
      })
      if (error || !data) {
        const { data: reservedInterview } = await getProjectInterview(supabase, user.id, project.id)
        if (reservedInterview)
          return { status: "success", interview: toInterviewView(reservedInterview), code: "INTERVIEW_QUESTIONS_READY" }
        throw new Error("Interview reservation failed")
      }
      interview = data
    }

    const requestId = crypto.randomUUID()
    const result = await executeConfiguredStructuredAiTask(
      createSupabaseAiUsageStore(trustedClient),
      {
        userId: user.id,
        projectId: project.id,
        taskType: "goal_validation",
        input: buildGoalValidationInput(project),
        outputSchema: goalValidationOutputSchema,
        requestId,
        promptVersion: INTERVIEW_PROMPT_VERSION,
        schemaVersion: "goal-validation-v1",
      },
      await getCurrentAiLocale(user.id),
    )

    const update = result.data.isValid
      ? {
          status: "questions_ready" as const,
          validatorResult: result.data,
          questions: result.data.questions,
          completedAt: null,
        }
      : {
          status: "failed" as const,
          validatorResult: result.data,
          questions: [],
          completedAt: null,
        }
    const { data, error } = await updateProjectInterviewFromServer(
      trustedClient,
      interview.id,
      update,
    )
    if (error || !data) throw new Error("Interview update failed")

    if (result.data.isValid) {
      await applyGoalValidationToProject(
        supabase,
        user.id,
        project.id,
        result.data.detectedDirection,
      )
    }

    revalidateInterviewPaths(project.id)
    return { status: "success", interview: toInterviewView(data), code: "INTERVIEW_QUESTIONS_READY" }
  } catch (error) {
    if (shouldUseDeterministicFallback(error)) {
      try {
        const trustedClient = createServiceSupabaseClient()
        const { data: pendingInterview } = await getProjectInterview(supabase, user.id, project.id)
        if (pendingInterview?.status === "pending") {
          const fallback = GoalValidationFallbackFactory.create(
            project,
            await getCurrentAiLocale(user.id),
          )
          const { data, error: fallbackSaveError } = await updateProjectInterviewFromServer(
            trustedClient,
            pendingInterview.id,
            {
              status: "questions_ready",
              validatorResult: fallback,
              questions: fallback.questions,
              completedAt: null,
              generationCompletedAt: new Date().toISOString(),
              failureCode: fallbackFailureCode(error),
              actualModel: "deterministic_fallback",
              contentLocale: await getCurrentAiLocale(user.id),
            },
          )
          if (!fallbackSaveError && data) {
            await applyGoalValidationToProject(
              supabase,
              user.id,
              project.id,
              fallback.detectedDirection,
            )
            console.info("learn2future.ai.deterministic_fallback", {
              taskType: "goal_validation",
              failureCode: fallbackFailureCode(error),
            })
            revalidateInterviewPaths(project.id)
            return {
              status: "success",
              interview: toInterviewView(data),
              code: "INTERVIEW_FALLBACK_APPLIED",
            }
          }
        }
      } catch {
        // Continue to the safe error response when the fallback cannot be persisted.
      }
    }
    try {
      const trustedClient = createServiceSupabaseClient()
      const { data } = await getProjectInterview(supabase, user.id, project.id)
      if (data?.status === "pending") {
        await updateProjectInterviewFromServer(trustedClient, data.id, { status: "failed" })
      }
    } catch {
      // The user-facing response remains safe even if failure metadata cannot be persisted.
    }
    return { status: "error", code: getInterviewErrorCode(error) }
  }
}

export async function saveProjectInterviewAnswersAction(
  projectId: string,
  answers: unknown,
): Promise<InterviewActionResult> {
  const context = await getOwnedProject(projectId)
  if (!context) return { status: "error", code: "INTERVIEW_PROJECT_UNAVAILABLE" }

  const { project, supabase, user } = context
  const { data: interview } = await getProjectInterview(supabase, user.id, project.id)
  const prepared = prepareAnswers(interview, answers, false)
  if (!prepared.success) return { status: "error", code: prepared.code }

  const { data, error } = await saveProjectInterviewAnswers(
    supabase,
    user.id,
    project.id,
    prepared.interview.id,
    prepared.answers,
  )
  if (error || !data)
    return { status: "error", code: "INTERVIEW_ANSWER_SAVE_FAILED" }

  revalidateInterviewPaths(project.id)
  return { status: "success", interview: toInterviewView(data), code: "INTERVIEW_ANSWERS_SAVED" }
}

export async function completeProjectInterviewAction(
  projectId: string,
  answers: unknown,
): Promise<InterviewActionResult> {
  const context = await getOwnedProject(projectId)
  if (!context) return { status: "error", code: "INTERVIEW_PROJECT_UNAVAILABLE" }

  const { project, supabase, user } = context
  const { data: interview } = await getProjectInterview(supabase, user.id, project.id)
  const prepared = prepareAnswers(interview, answers, true)
  if (!prepared.success) return { status: "error", code: prepared.code }

  const { data: saved, error: saveError } = await saveProjectInterviewAnswers(
    supabase,
    user.id,
    project.id,
    prepared.interview.id,
    prepared.answers,
  )
  if (saveError || !saved)
    return { status: "error", code: "INTERVIEW_ANSWER_SAVE_FAILED" }

  try {
    const trustedClient = createServiceSupabaseClient()
    const requestId = crypto.randomUUID()
    const result = await executeConfiguredStructuredAiTask(
      createSupabaseAiUsageStore(trustedClient),
      {
        userId: user.id,
        projectId: project.id,
        taskType: "interview_summary",
        input: buildInterviewSummaryInput(
          project,
          prepared.validation,
          prepared.questions,
          prepared.answers,
        ),
        outputSchema: learningProfileOutputSchema,
        requestId,
        promptVersion: INTERVIEW_PROMPT_VERSION,
        schemaVersion: "learning-profile-v1",
      },
      await getCurrentAiLocale(user.id),
    )
    const { data, error } = await updateProjectInterviewFromServer(trustedClient, saved.id, {
      status: "completed",
      learningProfile: result.data,
      completedAt: new Date().toISOString(),
      generationRequestId: result.requestId,
      generationCompletedAt: new Date().toISOString(),
      failureCode: null,
      actualModel: result.model,
      contentLocale: await getCurrentAiLocale(user.id),
    })
    if (error || !data) throw new Error("Learning profile persistence failed")
    await applyLearningProfileToProject(supabase, user.id, project.id, {
      direction: result.data.direction,
      current_level: result.data.currentLevel,
      weekly_hours: result.data.weeklyHours,
    })

    revalidateInterviewPaths(project.id)
    return { status: "success", interview: toInterviewView(data), code: "INTERVIEW_PROFILE_READY" }
  } catch (error) {
    if (shouldUseDeterministicFallback(error)) {
      const fallback = LearningProfileFallbackFactory.create(
        {
          project,
          validation: prepared.validation,
          answers: prepared.answers,
        },
        await getCurrentAiLocale(user.id),
      )
      const trustedClient = createServiceSupabaseClient()
      const { data, error: fallbackSaveError } = await updateProjectInterviewFromServer(
        trustedClient,
        saved.id,
        {
          status: "completed",
          learningProfile: fallback,
          completedAt: new Date().toISOString(),
          generationCompletedAt: new Date().toISOString(),
          failureCode: fallbackFailureCode(error),
          actualModel: "deterministic_fallback",
          contentLocale: await getCurrentAiLocale(user.id),
        },
      )
      if (!fallbackSaveError && data) {
        revalidateInterviewPaths(project.id)
        return {
          status: "success",
          interview: toInterviewView(data),
          code: "INTERVIEW_FALLBACK_APPLIED",
        }
      }
    }
    return { status: "error", code: getInterviewErrorCode(error) }
  }
}

export async function applySuggestedGoalAction(
  projectId: string,
  expectedGoal: string,
): Promise<InterviewActionResult> {
  const context = await getOwnedProject(projectId)
  if (!context) return { status: "error", code: "INTERVIEW_PROJECT_UNAVAILABLE" }
  const { project, supabase, user } = context
  const parsedExpectedGoal = z.string().trim().min(10).max(1000).safeParse(expectedGoal)
  if (!parsedExpectedGoal.success) return { status: "error", code: "INTERVIEW_DATA_INVALID" }
  const { data: interview } = await getProjectInterview(supabase, user.id, project.id)
  const validation = goalValidationOutputSchema.safeParse(interview?.validator_result)
  if (!interview || interview.status !== "failed" || !validation.success || validation.data.isValid)
    return { status: "error", code: "INTERVIEW_NOT_READY" }
  const suggestedGoal = validation.data.normalizedGoal
  const { data, error } = await applySuggestedLearningProjectGoal(
    supabase,
    user.id,
    project.id,
    parsedExpectedGoal.data,
    suggestedGoal,
  )
  if (error || !data) return { status: "error", code: "INTERVIEW_GOAL_UPDATE_FAILED" }
  revalidateInterviewPaths(project.id)
  return { status: "success", interview: toInterviewView(interview), code: "INTERVIEW_SUGGESTED_GOAL_APPLIED" }
}

function prepareAnswers(interview: ProjectInterview | null, answers: unknown, requireAll: boolean) {
  if (!interview || interview.status !== "questions_ready") {
    return { success: false as const, code: "INTERVIEW_NOT_READY" as const }
  }
  const questions = interviewQuestionSchema.array().safeParse(interview.questions)
  const validation = goalValidationOutputSchema.safeParse(interview.validator_result)
  const parsedAnswers = interviewAnswersSchema.safeParse(answers)
  if (!questions.success || !validation.success || !parsedAnswers.success) {
    return {
      success: false as const,
      code: "INTERVIEW_DATA_INVALID" as const,
    }
  }
  const checked = validateInterviewAnswers(questions.data, parsedAnswers.data, { requireAll })
  if (!checked.success) return { success: false as const, code: "INTERVIEW_ANSWERS_INVALID" as const }

  return {
    success: true as const,
    interview,
    questions: questions.data,
    validation: validation.data,
    answers: checked.data,
  }
}

function getInterviewErrorCode(error: unknown) {
  if (error instanceof AiRouterError) {
    if (error.code === "AI_USER_DAILY_REQUEST_LIMIT") {
      return "AI_USER_DAILY_REQUEST_LIMIT" as const
    }
    if (error.code === "AI_DISABLED") return "AI_DISABLED" as const
    if (error.code === "AI_INVALID_OUTPUT" || error.code === "AI_INVALID_JSON") {
      return "AI_INVALID_OUTPUT" as const
    }
  }
  return "AI_REQUEST_FAILED" as const
}
