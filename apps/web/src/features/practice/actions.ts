"use server"

import { revalidatePath } from "next/cache"
import {
  archivePracticeTaskFromServer,
  createPracticeTaskReservation,
  getAcceptedRoadmapForProject,
  getLatestLessonForNode,
  getLatestPracticeSubmission,
  getEvaluationForSubmission,
  getLatestPracticeTaskForLesson,
  getLearningProject,
  getProjectInterview,
  getPracticeTaskForUser,
  getRoadmapNode,
  listRoadmapNodes,
  practiceJson,
  savePracticeSubmissionFromServer,
  updatePracticeTaskFromServer,
  type PracticeTask,
} from "@learn2future/database"
import { createSupabaseAiUsageStore } from "@learn2future/database/ai-usage"
import {
  createServerSupabaseClient,
  createServiceSupabaseClient,
} from "@learn2future/database/server"
import { AiRouterError } from "@learn2future/ai/server"
import { executeConfiguredStructuredAiTask } from "@/features/ai/runtime-config"
import { getCurrentAiLocale, getPersistedContentLocale } from "@/features/ai/locale"

import { fallbackFailureCode, shouldUseDeterministicFallback } from "../ai/deterministic-fallback"
import { learningProfileOutputSchema } from "../interviews/interview.schemas"
import { lessonOutputSchema } from "../lessons/lesson.schemas"
import { projectIdSchema } from "../projects/project.schema"
import { evaluatePracticeSubmissionAction } from "../evaluations/actions"
import { PracticeFallbackFactory } from "./practice-fallback.factory"
import { buildPracticeGenerationInput, PRACTICE_PROMPT_VERSION } from "./practice.prompts"
import {
  practiceNodeIdSchema,
  practiceSubmissionInputSchema,
  practiceTaskIdSchema,
  practiceGenerationOutputSchema,
  practiceTaskTypes,
  practiceRubricDiagnostics,
  practiceTaskOutputSchema,
  type PracticeGenerationOutput,
  type PracticeTaskOutput,
  type PracticeSubmissionInput,
} from "./practice.schemas"
import {
  toPracticeSubmissionView,
  toEvaluationView,
  type PracticeActionCode,
  toPracticeTaskView,
  type PracticeActionResult,
} from "./practice.types"

const allowedNodeStatuses = new Set(["available", "in_progress", "passed"])

async function getPracticeContext(projectId: string, nodeId: string) {
  const parsedProjectId = projectIdSchema.safeParse(projectId)
  const parsedNodeId = practiceNodeIdSchema.safeParse(nodeId)
  if (!parsedProjectId.success || !parsedNodeId.success) return null
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const { data: project } = await getLearningProject(supabase, user.id, parsedProjectId.data)
  if (!project) return null
  const { data: roadmap } = await getAcceptedRoadmapForProject(supabase, user.id, project.id)
  if (!roadmap) return null
  const { data: node } = await getRoadmapNode(supabase, roadmap.id, parsedNodeId.data)
  if (!node || !allowedNodeStatuses.has(node.status)) return null
  const { data: lesson } = await getLatestLessonForNode(
    supabase,
    user.id,
    project.id,
    roadmap.id,
    node.id,
  )
  if (!lesson || !["ready", "fallback_ready"].includes(lesson.status)) return null
  const parsedLesson = lessonOutputSchema.safeParse(lesson.content)
  if (!parsedLesson.success) return null
  const { data: interview } = await getProjectInterview(supabase, user.id, project.id)
  const profile = learningProfileOutputSchema.safeParse(interview?.learning_profile)
  if (!profile.success) return null
  const { data: nodes } = await listRoadmapNodes(supabase, roadmap.id)
  return {
    supabase,
    user,
    project,
    roadmap,
    node,
    lesson,
    lessonContent: parsedLesson.data,
    profile: profile.data,
    completedNodes: (nodes ?? [])
      .filter((candidate) => candidate.status === "passed")
      .sort((a, b) => b.order_index - a.order_index)
      .slice(0, 5),
  }
}

function revalidatePracticePaths(projectId: string, nodeId: string) {
  revalidatePath(`/projects/${projectId}/learn/${nodeId}`)
  revalidatePath(`/projects/${projectId}/roadmap`)
}

export async function ensurePracticeTaskAction(
  projectId: string,
  nodeId: string,
): Promise<PracticeActionResult> {
  const context = await getPracticeContext(projectId, nodeId)
  if (!context)
    return { status: "error", code: "PRACTICE_UNAVAILABLE" }
  const { data: existing } = await getLatestPracticeTaskForLesson(context.supabase, {
    userId: context.user.id,
    projectId: context.project.id,
    roadmapId: context.roadmap.id,
    nodeId: context.node.id,
    lessonId: context.lesson.id,
  })
  if (existing?.status === "ready" || existing?.status === "fallback_ready")
    return finishReadyPractice(context, existing)
  if (
    existing?.status === "generating" &&
    Date.now() - new Date(existing.updated_at).getTime() < 5 * 60_000
  )
    return {
      status: "generating",
      code: "PRACTICE_GENERATING",
    }
  const trusted = createServiceSupabaseClient()
  if (existing?.status === "generating")
    await updatePracticeTaskFromServer(trusted, existing.id, { status: "failed" })
  return generatePracticeTask(context, existing?.status === "failed" ? existing : null)
}

export async function regeneratePracticeTaskAction(
  projectId: string,
  nodeId: string,
  confirmed = false,
): Promise<PracticeActionResult> {
  const context = await getPracticeContext(projectId, nodeId)
  if (!context) return { status: "error", code: "PRACTICE_UNAVAILABLE" }
  const { data: existing } = await getLatestPracticeTaskForLesson(context.supabase, {
    userId: context.user.id,
    projectId: context.project.id,
    roadmapId: context.roadmap.id,
    nodeId: context.node.id,
    lessonId: context.lesson.id,
  })
  if (!existing || !["ready", "fallback_ready"].includes(existing.status))
    return { status: "error", code: "PRACTICE_NOT_READY" }
  if (!confirmed)
    return {
      status: "confirmation_required",
      code: "PRACTICE_REGENERATION_CONFIRMATION_REQUIRED",
    }
  const { error } = await archivePracticeTaskFromServer(createServiceSupabaseClient(), existing.id)
  if (error) return { status: "error", code: "PRACTICE_REGENERATION_PREPARE_FAILED" }
  return generatePracticeTask(context, null, existing.generation_version + 1)
}

async function generatePracticeTask(
  context: NonNullable<Awaited<ReturnType<typeof getPracticeContext>>>,
  retry: PracticeTask | null,
  requestedVersion?: number,
): Promise<PracticeActionResult> {
  const trusted = createServiceSupabaseClient()
  const requestId = crypto.randomUUID()
  const outputLocale =
    getPersistedContentLocale(context.lesson.content_locale) ??
    (await getCurrentAiLocale(context.user.id))
  let reservation: PracticeTask | null = retry
  try {
    if (retry) {
      const { data, error } = await updatePracticeTaskFromServer(trusted, retry.id, {
        status: "generating",
        ai_request_id: requestId,
        generation_started_at: new Date().toISOString(),
        generation_completed_at: null,
        failure_code: null,
        attempt_count: retry.attempt_count + 1,
      })
      if (error || !data) throw new Error("Practice retry reservation failed")
      reservation = data
    } else {
      const { data, error } = await createPracticeTaskReservation(trusted, {
        projectId: context.project.id,
        roadmapId: context.roadmap.id,
        nodeId: context.node.id,
        lessonId: context.lesson.id,
        userId: context.user.id,
        title: context.node.title,
        promptVersion: PRACTICE_PROMPT_VERSION,
        requestId,
        generationVersion: requestedVersion ?? 1,
      })
      if (error || !data) {
        const { data: concurrent } = await getLatestPracticeTaskForLesson(context.supabase, {
          userId: context.user.id,
          projectId: context.project.id,
          roadmapId: context.roadmap.id,
          nodeId: context.node.id,
          lessonId: context.lesson.id,
        })
        if (concurrent?.status === "ready" || concurrent?.status === "fallback_ready")
          return finishReadyPractice(context, concurrent)
        if (concurrent?.status === "generating")
          return { status: "generating", code: "PRACTICE_GENERATING" }
        throw new Error("Practice reservation failed")
      }
      reservation = data
    }
    const generated = await executeConfiguredStructuredAiTask(
      createSupabaseAiUsageStore(trusted),
      {
        userId: context.user.id,
        projectId: context.project.id,
        taskType: "practice_generation",
        input: buildPracticeGenerationInput({
          project: context.project,
          profile: context.profile,
          node: context.node,
          lesson: context.lessonContent,
          completedNodes: context.completedNodes,
        }),
        outputSchema: practiceGenerationOutputSchema,
        requestId,
        promptVersion: PRACTICE_PROMPT_VERSION,
        schemaVersion: "practice-task-v1",
        validationDiagnostics: practiceRubricDiagnostics,
      },
      outputLocale,
    )
    const task = toPersistedPracticeTask(generated.data, context.node)
    const { data: saved, error: saveError } = await updatePracticeTaskFromServer(
      trusted,
      reservation.id,
      {
        status: "ready",
        task_type: task.taskType,
        submission_types: practiceJson(task.submissionTypes),
        evaluation_strategy: task.evaluationStrategy,
        title: task.title,
        instructions: task.instructions,
        content: practiceJson({
          description: task.description,
          difficulty: task.difficulty,
          requirements: task.requirements,
          starterContent: task.starterContent,
          examples: task.examples,
        }),
        rubric: practiceJson(task.rubric),
        tool_requirements: practiceJson(task.toolRequirements),
        passing_score: task.rubric.passingScore,
        ai_request_id: generated.requestId,
        generation_metadata: practiceJson({ fallbackUsed: false, outputLocale }),
        generation_completed_at: new Date().toISOString(),
        failure_code: null,
      },
    )
    if (saveError || !saved) throw new Error("Practice persistence failed")
    return finishReadyPractice(context, saved)
  } catch (cause) {
    if (reservation && shouldUseDeterministicFallback(cause)) {
      const fallback = PracticeFallbackFactory.create(context.node, outputLocale)
      const { data: saved, error: fallbackSaveError } = await updatePracticeTaskFromServer(
        trusted,
        reservation.id,
        {
          status: "fallback_ready",
          task_type: fallback.taskType,
          submission_types: practiceJson(fallback.submissionTypes),
          evaluation_strategy: fallback.evaluationStrategy,
          title: fallback.title,
          instructions: fallback.instructions,
          content: practiceJson({
            description: fallback.description,
            difficulty: fallback.difficulty,
            requirements: fallback.requirements,
            starterContent: fallback.starterContent,
            examples: fallback.examples,
          }),
          rubric: practiceJson(fallback.rubric),
          tool_requirements: practiceJson(fallback.toolRequirements),
          passing_score: fallback.rubric.passingScore,
          ai_request_id: requestId,
          generation_metadata: practiceJson({ fallbackUsed: true, outputLocale }),
          generation_completed_at: new Date().toISOString(),
          failure_code: fallbackFailureCode(cause),
        },
      )
      if (!fallbackSaveError && saved) return finishReadyPractice(context, saved)
    }
    if (reservation)
      await updatePracticeTaskFromServer(trusted, reservation.id, {
        status: "failed",
        generation_completed_at: new Date().toISOString(),
        failure_code: cause instanceof AiRouterError ? cause.code : "AI_PERSISTENCE_FAILED",
      })
    return { status: "error", code: practiceErrorCode(cause) }
  }
}

function toPersistedPracticeTask(
  generated: PracticeGenerationOutput,
  node: { title: string; difficulty: string },
): PracticeTaskOutput {
  return practiceTaskOutputSchema.parse({
    title: node.title,
    description: generated.instruction,
    taskType: normalizePracticeTaskType(generated.type),
    submissionTypes: [normalizeSubmissionType(generated.expectedAnswerFormat)],
    evaluationStrategy: "ai_only",
    difficulty: node.difficulty,
    instructions: generated.instruction,
    requirements: generated.rubricCriteria.map((criterion) => criterion.description),
    starterContent: null,
    examples: [],
    rubric: {
      criteria: generated.rubricCriteria.map((criterion) => ({
        id: crypto.randomUUID(),
        name: criterion.criterion,
        description: criterion.description,
        weight: criterion.weight,
        required: criterion.required,
        evidenceExpected: [criterion.evidence],
      })),
      passingScore: generated.passingScore,
    },
    toolRequirements: [],
    objectiveConfig: null,
  })
}

function normalizePracticeTaskType(value: string): PracticeTaskOutput["taskType"] {
  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, "_")
  return practiceTaskTypes.find((candidate) => candidate === normalized) ?? "long_answer"
}

function normalizeSubmissionType(value: string): "text" | "code" | "text_with_code" {
  const normalized = value.trim().toLowerCase()
  if (normalized.includes("code") && (normalized.includes("text") || normalized.includes("explanation")))
    return "text_with_code"
  if (normalized.includes("code")) return "code"
  return "text"
}

async function finishReadyPractice(
  context: NonNullable<Awaited<ReturnType<typeof getPracticeContext>>>,
  task: PracticeTask,
): Promise<PracticeActionResult> {
  const view = toPracticeTaskView(task)
  if (!view)
    return { status: "error", code: "PRACTICE_DATA_INVALID" }
  const { data: submission } = await getLatestPracticeSubmission(context.supabase, {
    practiceTaskId: task.id,
    userId: context.user.id,
  })
  const { data: evaluation } = submission
    ? await getEvaluationForSubmission(context.supabase, submission.id)
    : { data: null }
  revalidatePracticePaths(context.project.id, context.node.id)
  return {
    status: "ready",
    task: view,
    submission: submission ? toPracticeSubmissionView(submission) : null,
    evaluation: evaluation ? toEvaluationView(evaluation) : null,
    ...(task.status === "fallback_ready"
      ? { code: "PRACTICE_FALLBACK_APPLIED" }
      : {}),
  }
}

export async function savePracticeDraftAction(
  projectId: string,
  nodeId: string,
  taskId: string,
  input: unknown,
): Promise<PracticeActionResult> {
  return saveSubmission(projectId, nodeId, taskId, input, "draft")
}

export async function submitPracticeSubmissionAction(
  projectId: string,
  nodeId: string,
  taskId: string,
  input: unknown,
): Promise<PracticeActionResult> {
  return saveSubmission(projectId, nodeId, taskId, input, "submitted")
}

async function saveSubmission(
  projectId: string,
  nodeId: string,
  taskId: string,
  input: unknown,
  status: "draft" | "submitted",
): Promise<PracticeActionResult> {
  const parsedTaskId = practiceTaskIdSchema.safeParse(taskId)
  const parsedInput = practiceSubmissionInputSchema.safeParse(input)
  const context = await getPracticeContext(projectId, nodeId)
  if (!parsedTaskId.success || !parsedInput.success || !context)
    return { status: "error", code: "PRACTICE_SUBMISSION_INVALID" }
  const { data: task } = await getPracticeTaskForUser(context.supabase, {
    taskId: parsedTaskId.data,
    userId: context.user.id,
    projectId: context.project.id,
    roadmapId: context.roadmap.id,
    nodeId: context.node.id,
  })
  if (!task || !["ready", "fallback_ready"].includes(task.status))
    return { status: "error", code: "PRACTICE_UNAVAILABLE" }
  if (!submissionAllowed(task, parsedInput.data))
    return { status: "error", code: "PRACTICE_SUBMISSION_TYPE_UNSUPPORTED" }
  if (!submissionHasRequiredContent(parsedInput.data))
    return { status: "error", code: "PRACTICE_SUBMISSION_REQUIRED" }
  const { data: existing } = await getLatestPracticeSubmission(context.supabase, {
    practiceTaskId: task.id,
    userId: context.user.id,
  })
  if (existing && ["submitted", "evaluating"].includes(existing.status) && status === "submitted")
    return {
      status: "submitted",
      submission: toPracticeSubmissionView(existing),
      code: "PRACTICE_SUBMISSION_ALREADY_SENT",
    }
  if (existing && ["submitted", "evaluating"].includes(existing.status))
    return { status: "error", code: "PRACTICE_SUBMISSION_AWAITING_EVALUATION" }
  const attemptNumber =
    existing?.status === "draft" ? existing.attempt_number : (existing?.attempt_number ?? 0) + 1
  const idempotencyKey = `${context.user.id}:${task.id}:${attemptNumber}`
  const { data: saved, error } = await savePracticeSubmissionFromServer(
    createServiceSupabaseClient(),
    {
      ...(existing?.status === "draft" ? { submissionId: existing.id } : {}),
      task,
      attemptNumber,
      idempotencyKey,
      status,
      submissionType: parsedInput.data.submissionType,
      textContent: parsedInput.data.textContent ?? null,
      codeContent: parsedInput.data.codeContent ?? null,
      structuredAnswers: parsedInput.data.structuredAnswers
        ? practiceJson(parsedInput.data.structuredAnswers)
        : null,
      attachments: null,
      externalLink: parsedInput.data.externalLink ?? null,
      selfExplanation: parsedInput.data.selfExplanation ?? null,
    },
  )
  if (error || !saved) {
    const { data: concurrent } = await getLatestPracticeSubmission(context.supabase, {
      practiceTaskId: task.id,
      userId: context.user.id,
    })
    if (
      concurrent &&
      concurrent.attempt_number === attemptNumber &&
      ["submitted", "evaluating", "evaluated"].includes(concurrent.status)
    )
      return finishReadyPractice(context, task)
    return { status: "error", code: "PRACTICE_SUBMISSION_SAVE_FAILED" }
  }
  revalidatePracticePaths(context.project.id, context.node.id)
  const submission = toPracticeSubmissionView(saved)
  if (status === "submitted") {
    await evaluatePracticeSubmissionAction(context.project.id, context.node.id, task.id, saved.id)
    return finishReadyPractice(context, task)
  }
  return status === "draft"
    ? { status: "saved", submission, code: "PRACTICE_DRAFT_SAVED" }
    : {
        status: "submitted",
        submission,
        code: "PRACTICE_SUBMISSION_SAVED",
      }
}

function submissionAllowed(task: PracticeTask, input: PracticeSubmissionInput) {
  return (
    Array.isArray(task.submission_types) && task.submission_types.includes(input.submissionType)
  )
}
function submissionHasRequiredContent(input: PracticeSubmissionInput) {
  if (input.submissionType === "text") return Boolean(input.textContent)
  if (input.submissionType === "code") return Boolean(input.codeContent)
  if (input.submissionType === "text_with_code")
    return Boolean(input.textContent && input.codeContent)
  if (input.submissionType === "link") return Boolean(input.externalLink)
  if (input.submissionType === "file") return false
  return Boolean(input.structuredAnswers && Object.keys(input.structuredAnswers).length > 0)
}
function practiceErrorCode(cause: unknown): PracticeActionCode {
  if (cause instanceof AiRouterError) {
    if (cause.code === "AI_USER_DAILY_REQUEST_LIMIT")
      return "AI_USER_DAILY_REQUEST_LIMIT"
    if (cause.code === "AI_TIMEOUT")
      return "AI_TIMEOUT"
    if (cause.code === "AI_INVALID_OUTPUT" || cause.code === "AI_INVALID_JSON")
      return "AI_INVALID_OUTPUT"
    if (cause.code === "AI_DISABLED") return "AI_DISABLED"
  }
  return "PRACTICE_GENERATION_FAILED"
}
