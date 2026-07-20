"use server"

import { revalidatePath } from "next/cache"
import {
  archiveLessonFromServer,
  createLessonReservation,
  getAcceptedRoadmapForProject,
  getLatestLessonForNode,
  getLearningProject,
  getProjectInterview,
  getRoadmapNode,
  lessonContentAsJson,
  listRoadmapEdges,
  listRoadmapNodes,
  markRoadmapNodeInProgressFromServer,
  updateLessonFromServer,
  type Lesson,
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
import { learningProfileOutputSchema } from "../interviews/interview.schemas"
import { projectIdSchema } from "../projects/project.schema"
import { LessonFallbackFactory } from "./lesson-fallback.factory"
import { buildLessonGenerationInput, LESSON_PROMPT_VERSION } from "./lesson.prompts"
import {
  lessonNodeIdSchema,
  lessonOutputSchema,
  lessonRegenerationReasonSchema,
  type LessonRegenerationReason,
} from "./lesson.schemas"
import { toLessonView, type LessonActionResult } from "./lesson.types"

const allowedNodeStatuses = new Set(["available", "in_progress", "passed"])

async function getLessonContext(projectId: string, nodeId: string) {
  const projectIdResult = projectIdSchema.safeParse(projectId)
  const nodeIdResult = lessonNodeIdSchema.safeParse(nodeId)
  if (!projectIdResult.success || !nodeIdResult.success) return null
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const { data: project } = await getLearningProject(supabase, user.id, projectIdResult.data)
  if (!project) return null
  const { data: roadmap } = await getAcceptedRoadmapForProject(supabase, user.id, project.id)
  if (!roadmap) return null
  const { data: node } = await getRoadmapNode(supabase, roadmap.id, nodeIdResult.data)
  if (!node || !allowedNodeStatuses.has(node.status)) return null
  const { data: interview } = await getProjectInterview(supabase, user.id, project.id)
  const profile = learningProfileOutputSchema.safeParse(interview?.learning_profile)
  if (!profile.success) return null
  const [nodesResult, edgesResult] = await Promise.all([
    listRoadmapNodes(supabase, roadmap.id),
    listRoadmapEdges(supabase, roadmap.id),
  ])
  const nodes = nodesResult.data ?? []
  const prerequisites = nodes
    .filter((candidate) =>
      edgesResult.data?.some(
        (edge) =>
          edge.type === "required" &&
          edge.target_node_id === node.id &&
          edge.source_node_id === candidate.id,
      ),
    )
    .sort((a, b) => b.order_index - a.order_index)
    .slice(0, 3)
  const completedNodes = nodes
    .filter((candidate) => candidate.status === "passed")
    .sort((a, b) => b.order_index - a.order_index)
    .slice(0, 5)
  return {
    supabase,
    user,
    project,
    roadmap,
    node,
    profile: profile.data,
    prerequisites,
    completedNodes,
  }
}

function revalidateLessonPaths(projectId: string, nodeId: string) {
  revalidatePath(`/projects/${projectId}/roadmap`)
  revalidatePath(`/projects/${projectId}/learn/${nodeId}`)
  revalidatePath(`/projects/${projectId}`)
}

export async function ensureLessonAction(
  projectId: string,
  nodeId: string,
): Promise<LessonActionResult> {
  const context = await getLessonContext(projectId, nodeId)
  if (!context) return { status: "error", message: "Тема недоступна для изучения." }
  const { data: existing } = await getLatestLessonForNode(
    context.supabase,
    context.user.id,
    context.project.id,
    context.roadmap.id,
    context.node.id,
  )
  if (existing?.status === "ready" || existing?.status === "fallback_ready")
    return finishReadyLesson(context, existing)
  if (
    existing?.status === "generating" &&
    Date.now() - new Date(existing.updated_at).getTime() < 5 * 60_000
  )
    return {
      status: "generating",
      message: "Урок уже готовится. Обновите страницу через несколько секунд.",
    }
  const trusted = createServiceSupabaseClient()
  if (existing?.status === "generating")
    await updateLessonFromServer(trusted, existing.id, { status: "failed" })
  return generateLesson(context, existing?.status === "failed" ? existing : null)
}

export async function regenerateLessonAction(
  projectId: string,
  nodeId: string,
  reason: unknown,
  confirmed = false,
): Promise<LessonActionResult> {
  const parsedReason = lessonRegenerationReasonSchema.safeParse(reason)
  const context = await getLessonContext(projectId, nodeId)
  if (!parsedReason.success || !context)
    return { status: "error", message: "Укажите понятную причину перегенерации." }
  const { data: existing } = await getLatestLessonForNode(
    context.supabase,
    context.user.id,
    context.project.id,
    context.roadmap.id,
    context.node.id,
  )
  if (!existing || !["ready", "fallback_ready"].includes(existing.status))
    return { status: "error", message: "Сначала откройте готовый урок." }
  if (!confirmed)
    return {
      status: "confirmation_required",
      message: "Предыдущая версия будет сохранена в архиве. Создать новую?",
    }
  const trusted = createServiceSupabaseClient()
  const { error: archiveError } = await archiveLessonFromServer(trusted, existing.id)
  if (archiveError)
    return { status: "error", message: "Не удалось подготовить новую версию урока." }
  return generateLesson(context, null, parsedReason.data, existing.generation_version + 1)
}

async function generateLesson(
  context: NonNullable<Awaited<ReturnType<typeof getLessonContext>>>,
  retry: Lesson | null,
  reason?: LessonRegenerationReason,
  requestedVersion?: number,
): Promise<LessonActionResult> {
  const trusted = createServiceSupabaseClient()
  const requestId = crypto.randomUUID()
  const contentLocale = await getCurrentAiLocale(context.user.id)
  let reservation: Lesson | null = retry
  try {
    if (retry) {
      const { data, error } = await updateLessonFromServer(trusted, retry.id, {
        status: "generating",
        title: context.node.title,
        content: {},
        model: null,
        provider: null,
        ai_request_id: requestId,
        generation_started_at: new Date().toISOString(),
        generation_completed_at: null,
        failure_code: null,
        attempt_count: retry.attempt_count + 1,
      })
      if (error || !data) throw new Error("Lesson retry reservation failed")
      reservation = data
    } else {
      const { data, error } = await createLessonReservation(trusted, {
        projectId: context.project.id,
        roadmapId: context.roadmap.id,
        nodeId: context.node.id,
        userId: context.user.id,
        title: context.node.title,
        promptVersion: LESSON_PROMPT_VERSION,
        requestId,
        generationVersion: requestedVersion ?? 1,
      })
      if (error || !data) {
        const { data: concurrent } = await getLatestLessonForNode(
          context.supabase,
          context.user.id,
          context.project.id,
          context.roadmap.id,
          context.node.id,
        )
        if (concurrent?.status === "ready" || concurrent?.status === "fallback_ready")
          return finishReadyLesson(context, concurrent)
        if (concurrent?.status === "generating")
          return { status: "generating", message: "Урок уже готовится." }
        throw new Error("Lesson reservation failed")
      }
      reservation = data
    }
    const generated = await executeConfiguredStructuredAiTask(
      createSupabaseAiUsageStore(trusted),
      {
        userId: context.user.id,
        projectId: context.project.id,
        taskType: "lesson_generation",
        input: buildLessonGenerationInput({
          project: context.project,
          profile: context.profile,
          node: context.node,
          prerequisites: context.prerequisites,
          completedNodes: context.completedNodes,
          reason,
        }),
        outputSchema: lessonOutputSchema,
        requestId,
        promptVersion: LESSON_PROMPT_VERSION,
        schemaVersion: "lesson-v1",
      },
      contentLocale,
    )
    const { data: saved, error: saveError } = await updateLessonFromServer(
      trusted,
      reservation.id,
      {
        status: "ready",
        title: generated.data.title,
        content: lessonContentAsJson(generated.data),
        model: generated.model,
        provider: generated.provider,
        ai_request_id: generated.requestId,
        generation_completed_at: new Date().toISOString(),
        failure_code: null,
        content_locale: contentLocale,
      },
    )
    if (saveError || !saved) throw new Error("Lesson persistence failed")
    return finishReadyLesson(context, saved)
  } catch (cause) {
    if (reservation && shouldUseDeterministicFallback(cause)) {
      const fallback = LessonFallbackFactory.create(
        {
          ...context.node,
          previousTopics: context.completedNodes,
        },
        await getCurrentAiLocale(context.user.id),
      )
      const { data: saved, error: fallbackSaveError } = await updateLessonFromServer(
        trusted,
        reservation.id,
        {
          status: "fallback_ready",
          title: fallback.title,
          content: lessonContentAsJson(fallback),
          model: "deterministic_fallback",
          provider: "system",
          ai_request_id: requestId,
          generation_completed_at: new Date().toISOString(),
          failure_code: fallbackFailureCode(cause),
          content_locale: contentLocale,
        },
      )
      if (!fallbackSaveError && saved) return finishReadyLesson(context, saved)
    }
    if (reservation)
      await updateLessonFromServer(trusted, reservation.id, {
        status: "failed",
        generation_completed_at: new Date().toISOString(),
        failure_code: cause instanceof AiRouterError ? cause.code : "AI_PERSISTENCE_FAILED",
      })
    return { status: "error", message: lessonErrorMessage(cause) }
  }
}

async function finishReadyLesson(
  context: NonNullable<Awaited<ReturnType<typeof getLessonContext>>>,
  lesson: Lesson,
): Promise<LessonActionResult> {
  const view = toLessonView(lesson)
  if (!view)
    return {
      status: "error",
      message: "Сохранённый урок имеет некорректную структуру. Попробуйте перегенерацию.",
    }
  if (context.node.status === "available")
    await markRoadmapNodeInProgressFromServer(
      createServiceSupabaseClient(),
      context.roadmap.id,
      context.node.id,
    )
  revalidateLessonPaths(context.project.id, context.node.id)
  return {
    status: "ready",
    lesson: view,
    ...(lesson.status === "fallback_ready"
      ? { message: "AI временно недоступен, поэтому использован базовый резервный материал." }
      : {}),
  }
}

function lessonErrorMessage(cause: unknown) {
  if (cause instanceof AiRouterError) {
    if (cause.code === "AI_USER_DAILY_REQUEST_LIMIT")
      return "Лимит AI-запросов на сегодня исчерпан."
    if (cause.code === "AI_TIMEOUT")
      return "Генерация заняла слишком много времени. Попробуйте ещё раз."
    if (cause.code === "AI_INVALID_OUTPUT" || cause.code === "AI_INVALID_JSON")
      return "AI вернул неполную структуру урока. Попробуйте ещё раз."
    if (cause.code === "AI_DISABLED") return "AI-ментор временно недоступен."
  }
  return "Не удалось подготовить урок. Попробуйте ещё раз."
}
