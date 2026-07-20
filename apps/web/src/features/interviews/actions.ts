"use server"

import { revalidatePath } from "next/cache"

import {
  createProjectInterview,
  getLearningProject,
  getProjectInterview,
  saveProjectInterviewAnswers,
  updateLearningProjectState,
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
  if (!context) return { status: "error", message: "Проект не найден или недоступен." }

  const { project, supabase, user } = context
  const { data: existing } = await getProjectInterview(supabase, user.id, project.id)
  if (existing && existing.status !== "failed") {
    return { status: "success", interview: toInterviewView(existing) }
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
          return { status: "success", interview: toInterviewView(reservedInterview) }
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
      await updateLearningProjectState(supabase, user.id, project.id, {
        status: "interview",
        archived_at: null,
        deleted_at: null,
      })
    }

    revalidateInterviewPaths(project.id)
    return { status: "success", interview: toInterviewView(data) }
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
            await updateLearningProjectState(supabase, user.id, project.id, {
              status: "interview",
              archived_at: null,
              deleted_at: null,
            })
            console.info("learn2future.ai.deterministic_fallback", {
              taskType: "goal_validation",
              failureCode: fallbackFailureCode(error),
            })
            revalidateInterviewPaths(project.id)
            return {
              status: "success",
              interview: toInterviewView(data),
              message: "AI временно недоступен, поэтому подготовлены базовые вопросы для старта.",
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
    return { status: "error", message: getInterviewErrorMessage(error) }
  }
}

export async function saveProjectInterviewAnswersAction(
  projectId: string,
  answers: unknown,
): Promise<InterviewActionResult> {
  const context = await getOwnedProject(projectId)
  if (!context) return { status: "error", message: "Проект не найден или недоступен." }

  const { project, supabase, user } = context
  const { data: interview } = await getProjectInterview(supabase, user.id, project.id)
  const prepared = prepareAnswers(interview, answers, false)
  if (!prepared.success) return { status: "error", message: prepared.message }

  const { data, error } = await saveProjectInterviewAnswers(
    supabase,
    user.id,
    project.id,
    prepared.interview.id,
    prepared.answers,
  )
  if (error || !data)
    return { status: "error", message: "Не удалось сохранить ответы. Повторите попытку." }

  revalidateInterviewPaths(project.id)
  return { status: "success", interview: toInterviewView(data), message: "Ответы сохранены." }
}

export async function completeProjectInterviewAction(
  projectId: string,
  answers: unknown,
): Promise<InterviewActionResult> {
  const context = await getOwnedProject(projectId)
  if (!context) return { status: "error", message: "Проект не найден или недоступен." }

  const { project, supabase, user } = context
  const { data: interview } = await getProjectInterview(supabase, user.id, project.id)
  const prepared = prepareAnswers(interview, answers, true)
  if (!prepared.success) return { status: "error", message: prepared.message }

  const { data: saved, error: saveError } = await saveProjectInterviewAnswers(
    supabase,
    user.id,
    project.id,
    prepared.interview.id,
    prepared.answers,
  )
  if (saveError || !saved)
    return { status: "error", message: "Не удалось сохранить ответы. Повторите попытку." }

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

    revalidateInterviewPaths(project.id)
    return { status: "success", interview: toInterviewView(data) }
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
          message: "AI временно недоступен, поэтому использован базовый резервный учебный профиль.",
        }
      }
    }
    return { status: "error", message: getInterviewErrorMessage(error) }
  }
}

function prepareAnswers(interview: ProjectInterview | null, answers: unknown, requireAll: boolean) {
  if (!interview || interview.status !== "questions_ready") {
    return { success: false as const, message: "Интервью пока не готово к ответам." }
  }
  const questions = interviewQuestionSchema.array().safeParse(interview.questions)
  const validation = goalValidationOutputSchema.safeParse(interview.validator_result)
  const parsedAnswers = interviewAnswersSchema.safeParse(answers)
  if (!questions.success || !validation.success || !parsedAnswers.success) {
    return {
      success: false as const,
      message: "Данные интервью повреждены. Запустите проверку цели заново.",
    }
  }
  const checked = validateInterviewAnswers(questions.data, parsedAnswers.data, { requireAll })
  if (!checked.success) return checked

  return {
    success: true as const,
    interview,
    questions: questions.data,
    validation: validation.data,
    answers: checked.data,
  }
}

function getInterviewErrorMessage(error: unknown) {
  if (error instanceof AiRouterError) {
    if (error.code === "AI_USER_DAILY_REQUEST_LIMIT") {
      return "Лимит AI-запросов на сегодня исчерпан. Попробуйте позже."
    }
    if (error.code === "AI_DISABLED") return "AI-наставник временно недоступен."
    if (error.code === "AI_INVALID_OUTPUT" || error.code === "AI_INVALID_JSON") {
      return "Наставник вернул неполный ответ. Повторите запрос."
    }
  }
  return "Не удалось получить ответ AI-наставника. Попробуйте ещё раз."
}
