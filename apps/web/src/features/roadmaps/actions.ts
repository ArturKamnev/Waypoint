"use server"

import { revalidatePath } from "next/cache"

import {
  acceptRoadmap,
  archiveRoadmapFromServer,
  createEditableRoadmapEdge,
  createEditableRoadmapNode,
  createRoadmap,
  deleteEditableRoadmapEdge,
  deleteEditableRoadmapNode,
  getLatestRoadmapForProject,
  getLearningProject,
  getProjectInterview,
  getRoadmapById,
  listRoadmapEdges,
  listRoadmapNodes,
  replaceRoadmapGraphFromServer,
  updateEditableRoadmap,
  updateEditableRoadmapNode,
  updateEditableRoadmapNodePosition,
  updateLearningProjectState,
  updateRoadmapFromServer,
  type Json,
} from "@learn2future/database"
import { createSupabaseAiUsageStore } from "@learn2future/database/ai-usage"
import {
  createServerSupabaseClient,
  createServiceSupabaseClient,
} from "@learn2future/database/server"
import {
  validateRoadmapGraph,
  type RoadmapEdgeType,
  type RoadmapNodeType,
} from "@learn2future/core"
import { AiRouterError } from "@learn2future/ai/server"
import { executeConfiguredStructuredAiTask } from "@/features/ai/runtime-config"

import { fallbackFailureCode, shouldUseDeterministicFallback } from "../ai/deterministic-fallback"
import { learningProfileOutputSchema } from "../interviews/interview.schemas"
import { projectIdSchema } from "../projects/project.schema"
import { RoadmapFallbackFactory } from "./roadmap-fallback.factory"
import {
  buildRoadmapGenerationInput,
  buildCompactRoadmapGenerationInput,
  buildRoadmapRepairInput,
  buildRoadmapReviewInput,
  ROADMAP_PROMPT_VERSION,
  ROADMAP_SCHEMA_VERSION,
} from "./roadmap.prompts"
import {
  editableRoadmapEdgeSchema,
  editableRoadmapNodeSchema,
  roadmapDetailsSchema,
  roadmapGenerationOutputSchema,
  roadmapIdSchema,
  roadmapNodePositionSchema,
  validateGeneratedRoadmap,
} from "./roadmap.schemas"
import type { RoadmapActionResult } from "./roadmap.types"

const paidReviewEnabled = () => process.env.ROADMAP_REVIEW_ENABLED === "true"

async function getOwnedProject(projectId: string) {
  const parsedProjectId = projectIdSchema.safeParse(projectId)
  if (!parsedProjectId.success) return null
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const { data: project } = await getLearningProject(supabase, user.id, parsedProjectId.data)
  if (!project) return null
  return { project, supabase, user }
}

async function getEditableOwnedRoadmap(projectId: string, roadmapId: string) {
  const context = await getOwnedProject(projectId)
  const parsedRoadmapId = roadmapIdSchema.safeParse(roadmapId)
  if (!context || !parsedRoadmapId.success) return null
  const { data: roadmap } = await getRoadmapById(
    context.supabase,
    context.user.id,
    parsedRoadmapId.data,
  )
  if (
    !roadmap ||
    roadmap.project_id !== context.project.id ||
    !["draft", "review"].includes(roadmap.status)
  )
    return null
  return { ...context, roadmap }
}

function revalidateRoadmapPaths(projectId: string) {
  revalidatePath(`/projects/${projectId}`)
  revalidatePath(`/projects/${projectId}/roadmap`)
  revalidatePath("/dashboard")
}

function error(message: string): RoadmapActionResult {
  return { status: "error", message }
}

export async function generateRoadmapAction(
  projectId: string,
  confirmedRegeneration = false,
): Promise<RoadmapActionResult> {
  const context = await getOwnedProject(projectId)
  if (!context) return error("Проект не найден или недоступен.")
  const { project, supabase, user } = context
  const { data: interview } = await getProjectInterview(supabase, user.id, project.id)
  const profile = learningProfileOutputSchema.safeParse(interview?.learning_profile)
  if (!interview || interview.status !== "completed" || !profile.success) {
    return error("Сначала завершите интервью с наставником, чтобы сформировать учебный профиль.")
  }

  const { data: latest } = await getLatestRoadmapForProject(supabase, user.id, project.id)
  if (latest) {
    const { data: existingNodes } = await listRoadmapNodes(supabase, latest.id)
    const hasNodes = (existingNodes?.length ?? 0) > 0
    if (hasNodes && !confirmedRegeneration) {
      return {
        status: "confirmation_required",
        message: "Новая генерация создаст отдельную версию учебного плана. Продолжить?",
      }
    }
    if (!hasNodes && latest.generation_metadata && isGenerating(latest.generation_metadata)) {
      return { status: "success", message: "Генерация уже выполняется." }
    }
  }

  const trustedClient = createServiceSupabaseClient()
  const requestId = crypto.randomUUID()
  try {
    if (latest && (confirmedRegeneration || !isGenerating(latest.generation_metadata))) {
      const { error: archiveError } = await archiveRoadmapFromServer(trustedClient, latest.id)
      if (archiveError) throw new Error("Could not archive the prior roadmap version")
    }

    const version = (latest?.version ?? 0) + 1
    const { data: roadmap, error: reservationError } = await createRoadmap(trustedClient, {
      projectId: project.id,
      userId: user.id,
      version,
      title: "Подготовка учебного плана",
      description: "AI-ментор готовит структуру обучения.",
      estimatedWeeks: 1,
      generationMetadata: {
        state: "generating",
        promptVersion: ROADMAP_PROMPT_VERSION,
        schemaVersion: ROADMAP_SCHEMA_VERSION,
      } satisfies Json,
      generationRequestId: requestId,
    })
    if (reservationError || !roadmap) {
      const { data: concurrentRoadmap } = await getLatestRoadmapForProject(
        supabase,
        user.id,
        project.id,
      )
      if (concurrentRoadmap)
        return { status: "success", message: "Учебный план уже готовится." }
      throw new Error("Could not reserve roadmap generation")
    }

    const generated = await executeConfiguredStructuredAiTask(createSupabaseAiUsageStore(trustedClient), {
      userId: user.id,
      projectId: project.id,
      taskType: "roadmap_generation",
      input: buildRoadmapGenerationInput(project, interview, profile.data),
      compactRetryInput: buildCompactRoadmapGenerationInput(project, interview, profile.data),
      repair: { buildInput: buildRoadmapRepairInput },
      outputSchema: roadmapGenerationOutputSchema,
      requestId,
      domainValidator: { validate: validateGeneratedRoadmap },
      promptVersion: ROADMAP_PROMPT_VERSION,
      schemaVersion: ROADMAP_SCHEMA_VERSION,
    })
    const reviewed = paidReviewEnabled()
      ? await executeConfiguredStructuredAiTask(createSupabaseAiUsageStore(trustedClient), {
          userId: user.id,
          projectId: project.id,
          taskType: "roadmap_review",
          input: buildRoadmapReviewInput(project, profile.data, generated.data),
          outputSchema: roadmapGenerationOutputSchema,
          requestId: crypto.randomUUID(),
          promptVersion: ROADMAP_PROMPT_VERSION,
          schemaVersion: ROADMAP_SCHEMA_VERSION,
        })
      : null
    const finalRoadmap = reviewed?.data ?? generated.data
    const temporaryIdToIndex = new Map(
      finalRoadmap.nodes.map((node, index) => [node.temporaryId, index]),
    )
    const { error: graphError } = await replaceRoadmapGraphFromServer(
      trustedClient,
      roadmap.id,
      finalRoadmap.nodes.map((node, index) => ({
        roadmapId: roadmap.id,
        title: node.title,
        description: node.description,
        learningOutcome: node.learningOutcome,
        difficulty: node.difficulty,
        estimatedMinutes: node.estimatedMinutes,
        type: node.type,
        orderIndex: node.orderIndex,
        positionX: (index % 4) * 280,
        positionY: Math.floor(index / 4) * 190,
      })),
      finalRoadmap.edges.map((edge) => ({
        sourceIndex: temporaryIdToIndex.get(edge.sourceTemporaryId) ?? -1,
        targetIndex: temporaryIdToIndex.get(edge.targetTemporaryId) ?? -1,
        type: edge.type,
      })),
    )
    if (graphError) throw new AiRouterError("AI_PERSISTENCE_FAILED")
    const { error: updateError } = await updateRoadmapFromServer(trustedClient, roadmap.id, {
      title: finalRoadmap.title,
      description: finalRoadmap.description,
      estimated_weeks: finalRoadmap.estimatedWeeks,
      generation_completed_at: new Date().toISOString(),
      failure_code: null,
      actual_model: generated.model,
      generation_metadata: {
        state: "ready",
        promptVersion: ROADMAP_PROMPT_VERSION,
        schemaVersion: ROADMAP_SCHEMA_VERSION,
        generationRequestId: generated.requestId,
        actualModel: generated.model,
        reviewRequestId: reviewed?.requestId ?? null,
        reviewApplied: reviewed !== null,
        repairUsed: generated.repairAttempted,
        nodeCount: finalRoadmap.nodes.length,
        edgeCount: finalRoadmap.edges.length,
      } satisfies Json,
    })
    if (updateError) throw new AiRouterError("AI_PERSISTENCE_FAILED")
    const { error: projectStateError } = await updateLearningProjectState(
      supabase,
      user.id,
      project.id,
      { status: "roadmap_review", archived_at: null, deleted_at: null },
    )
    if (projectStateError) throw new AiRouterError("AI_PERSISTENCE_FAILED")
    revalidateRoadmapPaths(project.id)
    return {
      status: "success",
      message: reviewed ? "Учебный план проверен и готов." : "Учебный план готов к проверке.",
    }
  } catch (cause) {
    const { data: reserved } = await getLatestRoadmapForProject(supabase, user.id, project.id)
    if (
      reserved &&
      reserved.generation_metadata &&
      isGenerating(reserved.generation_metadata) &&
      shouldUseDeterministicFallback(cause)
    ) {
      try {
        const fallback = RoadmapFallbackFactory.create({ project, profile: profile.data })
        const temporaryIdToIndex = new Map(
          fallback.nodes.map((node, index) => [node.temporaryId, index]),
        )
        const { error: graphError } = await replaceRoadmapGraphFromServer(
          trustedClient,
          reserved.id,
          fallback.nodes.map((node, index) => ({
            roadmapId: reserved.id,
            title: node.title,
            description: node.description,
            learningOutcome: node.learningOutcome,
            difficulty: node.difficulty,
            estimatedMinutes: node.estimatedMinutes,
            type: node.type,
            orderIndex: node.orderIndex,
            positionX: (index % 4) * 280,
            positionY: Math.floor(index / 4) * 190,
          })),
          fallback.edges.map((edge) => ({
            sourceIndex: temporaryIdToIndex.get(edge.sourceTemporaryId) ?? -1,
            targetIndex: temporaryIdToIndex.get(edge.targetTemporaryId) ?? -1,
            type: edge.type,
          })),
        )
        if (graphError) throw graphError
        const { error: updateError } = await updateRoadmapFromServer(trustedClient, reserved.id, {
          title: fallback.title,
          description: fallback.description,
          estimated_weeks: fallback.estimatedWeeks,
          generation_completed_at: new Date().toISOString(),
          failure_code: fallbackFailureCode(cause),
          actual_model: "deterministic_fallback",
          generation_metadata: {
            state: "fallback_ready",
            promptVersion: ROADMAP_PROMPT_VERSION,
            schemaVersion: ROADMAP_SCHEMA_VERSION,
            generationRequestId: requestId,
            actualModel: "deterministic_fallback",
            fallbackUsed: true,
            nodeCount: fallback.nodes.length,
            edgeCount: fallback.edges.length,
          } satisfies Json,
        })
        if (updateError) throw updateError
        const { error: projectStateError } = await updateLearningProjectState(
          supabase,
          user.id,
          project.id,
          { status: "roadmap_review", archived_at: null, deleted_at: null },
        )
        if (projectStateError) throw projectStateError
        revalidateRoadmapPaths(project.id)
        return {
          status: "success",
          message:
            "AI временно недоступен, поэтому сохранён базовый резервный учебный план. Его можно отредактировать перед принятием.",
        }
      } catch {
        // A persistence failure is handled below and never reported as a successful fallback.
      }
    }
    if (reserved && reserved.generation_metadata && isGenerating(reserved.generation_metadata)) {
      await updateRoadmapFromServer(trustedClient, reserved.id, {
        generation_metadata: {
          state: "error",
          promptVersion: ROADMAP_PROMPT_VERSION,
          schemaVersion: ROADMAP_SCHEMA_VERSION,
          ...(cause instanceof AiRouterError ? { errorCode: cause.code } : {}),
        } satisfies Json,
        generation_completed_at: new Date().toISOString(),
        failure_code: cause instanceof AiRouterError ? cause.code : "AI_PERSISTENCE_FAILED",
      })
    }
    return error(getRoadmapErrorMessage(cause, requestId))
  }
}

export async function updateRoadmapDetailsAction(
  projectId: string,
  roadmapId: string,
  input: unknown,
): Promise<RoadmapActionResult> {
  const parsed = roadmapDetailsSchema.safeParse(input)
  const context = await getEditableOwnedRoadmap(projectId, roadmapId)
  if (!parsed.success || !context) return error("Roadmap недоступен для редактирования.")
  const { data, error: updateError } = await updateEditableRoadmap(
    context.supabase,
    context.user.id,
    context.project.id,
    context.roadmap.id,
    { title: parsed.data.title, description: parsed.data.description },
  )
  if (updateError || !data) return error("Не удалось сохранить описание roadmap.")
  revalidateRoadmapPaths(projectId)
  return { status: "success", message: "Описание roadmap сохранено." }
}

export async function addRoadmapNodeAction(
  projectId: string,
  roadmapId: string,
  input: unknown,
): Promise<RoadmapActionResult> {
  const parsed = editableRoadmapNodeSchema.safeParse(input)
  const context = await getEditableOwnedRoadmap(projectId, roadmapId)
  if (!parsed.success || !context) return error("Проверьте данные нового узла.")
  const { data: nodes } = await listRoadmapNodes(context.supabase, context.roadmap.id)
  if ((nodes?.length ?? 0) >= 20) return error("В roadmap может быть не больше 20 узлов.")
  const duplicate = nodes?.some(
    (node) => node.title.trim().toLocaleLowerCase() === parsed.data.title.toLocaleLowerCase(),
  )
  if (duplicate) return error("Узел с таким названием уже есть.")
  const { data, error: insertError } = await createEditableRoadmapNode(context.supabase, {
    roadmapId: context.roadmap.id,
    ...parsed.data,
    status: "locked",
  })
  if (insertError || !data) return error("Не удалось добавить узел.")
  revalidateRoadmapPaths(projectId)
  return { status: "success", message: "Узел добавлен." }
}

export async function updateRoadmapNodeAction(
  projectId: string,
  roadmapId: string,
  nodeId: string,
  input: unknown,
): Promise<RoadmapActionResult> {
  const parsed = editableRoadmapNodeSchema.safeParse(input)
  const context = await getEditableOwnedRoadmap(projectId, roadmapId)
  if (!parsed.success || !context || !roadmapIdSchema.safeParse(nodeId).success)
    return error("Проверьте данные узла.")
  const { data: nodes } = await listRoadmapNodes(context.supabase, context.roadmap.id)
  const duplicate = nodes?.some(
    (node) =>
      node.id !== nodeId &&
      node.title.trim().toLocaleLowerCase() === parsed.data.title.toLocaleLowerCase(),
  )
  if (duplicate) return error("Узел с таким названием уже есть.")
  const currentNode = nodes?.find((node) => node.id === nodeId)
  const nodeAtRequestedOrder = nodes?.find(
    (node) => node.id !== nodeId && node.order_index === parsed.data.orderIndex,
  )
  if (currentNode && nodeAtRequestedOrder) {
    const { error: moveError } = await updateEditableRoadmapNode(
      context.supabase,
      context.roadmap.id,
      nodeAtRequestedOrder.id,
      {
        title: nodeAtRequestedOrder.title,
        description: nodeAtRequestedOrder.description,
        learning_outcome: nodeAtRequestedOrder.learning_outcome,
        difficulty: nodeAtRequestedOrder.difficulty,
        estimated_minutes: nodeAtRequestedOrder.estimated_minutes,
        type: nodeAtRequestedOrder.type,
        order_index: currentNode.order_index,
        position_x: nodeAtRequestedOrder.position_x,
        position_y: nodeAtRequestedOrder.position_y,
      },
    )
    if (moveError) return error("Не удалось безопасно изменить порядок узлов.")
  }
  const { data, error: updateError } = await updateEditableRoadmapNode(
    context.supabase,
    context.roadmap.id,
    nodeId,
    {
      title: parsed.data.title,
      description: parsed.data.description,
      learning_outcome: parsed.data.learningOutcome,
      difficulty: parsed.data.difficulty,
      estimated_minutes: parsed.data.estimatedMinutes,
      type: parsed.data.type,
      order_index: parsed.data.orderIndex,
      position_x: parsed.data.positionX,
      position_y: parsed.data.positionY,
    },
  )
  if (updateError || !data) return error("Не удалось обновить узел.")
  revalidateRoadmapPaths(projectId)
  return { status: "success", message: "Узел обновлён." }
}

/** Canvas positions are a small independent write after, never during, a drag. */
export async function updateRoadmapNodePositionAction(
  projectId: string,
  roadmapId: string,
  nodeId: string,
  input: unknown,
): Promise<RoadmapActionResult> {
  const parsed = roadmapNodePositionSchema.safeParse(input)
  const context = await getEditableOwnedRoadmap(projectId, roadmapId)
  if (!parsed.success || !context || !roadmapIdSchema.safeParse(nodeId).success)
    return error("Не удалось сохранить позицию узла.")

  const { data, error: updateError } = await updateEditableRoadmapNodePosition(
    context.supabase,
    context.roadmap.id,
    nodeId,
    { position_x: parsed.data.positionX, position_y: parsed.data.positionY },
  )
  if (updateError || !data) return error("Не удалось сохранить позицию узла.")
  return { status: "success" }
}

export async function deleteRoadmapNodeAction(
  projectId: string,
  roadmapId: string,
  nodeId: string,
): Promise<RoadmapActionResult> {
  const context = await getEditableOwnedRoadmap(projectId, roadmapId)
  if (!context || !roadmapIdSchema.safeParse(nodeId).success)
    return error("Узел недоступен для удаления.")
  const { data, error: deleteError } = await deleteEditableRoadmapNode(
    context.supabase,
    context.roadmap.id,
    nodeId,
  )
  if (deleteError || !data) return error("Не удалось удалить узел.")
  revalidateRoadmapPaths(projectId)
  return { status: "success", message: "Узел и его связи удалены." }
}

export async function addRoadmapDependencyAction(
  projectId: string,
  roadmapId: string,
  input: unknown,
): Promise<RoadmapActionResult> {
  const parsed = editableRoadmapEdgeSchema.safeParse(input)
  const context = await getEditableOwnedRoadmap(projectId, roadmapId)
  if (!parsed.success || !context) return error("Проверьте зависимость между узлами.")
  const [nodeResult, edgeResult] = await Promise.all([
    listRoadmapNodes(context.supabase, context.roadmap.id),
    listRoadmapEdges(context.supabase, context.roadmap.id),
  ])
  const nodes = nodeResult.data ?? []
  const edges = edgeResult.data ?? []
  const validation = validateRoadmapGraph(
    {
      nodes: nodes.map((node) => ({
        id: node.id,
        title: node.title,
        type: node.type as RoadmapNodeType,
        orderIndex: node.order_index,
      })),
      edges: [
        ...edges.map((edge) => ({
          sourceId: edge.source_node_id,
          targetId: edge.target_node_id,
          type: edge.type as RoadmapEdgeType,
        })),
        {
          sourceId: parsed.data.sourceNodeId,
          targetId: parsed.data.targetNodeId,
          type: parsed.data.type,
        },
      ],
    },
    { minNodes: 1 },
  )
  if (!validation.valid) return error(validation.issues[0] ?? "Некорректная зависимость.")
  const { error: insertError } = await createEditableRoadmapEdge(context.supabase, {
    roadmapId: context.roadmap.id,
    ...parsed.data,
  })
  if (insertError) return error("Не удалось сохранить зависимость.")
  revalidateRoadmapPaths(projectId)
  return { status: "success", message: "Зависимость добавлена." }
}

export async function deleteRoadmapDependencyAction(
  projectId: string,
  roadmapId: string,
  edgeId: string,
): Promise<RoadmapActionResult> {
  const context = await getEditableOwnedRoadmap(projectId, roadmapId)
  if (!context || !roadmapIdSchema.safeParse(edgeId).success)
    return error("Связь недоступна для удаления.")
  const { data, error: deleteError } = await deleteEditableRoadmapEdge(
    context.supabase,
    context.roadmap.id,
    edgeId,
  )
  if (deleteError || !data) return error("Не удалось удалить связь.")
  revalidateRoadmapPaths(projectId)
  return { status: "success", message: "Зависимость удалена." }
}

export async function acceptRoadmapAction(
  projectId: string,
  roadmapId: string,
): Promise<RoadmapActionResult> {
  const context = await getOwnedProject(projectId)
  if (!context) return error("ROADMAP_NOT_FOUND")
  const parsedRoadmapId = roadmapIdSchema.safeParse(roadmapId)
  if (!parsedRoadmapId.success) return error("ROADMAP_NOT_FOUND")
  const { data: roadmap } = await getRoadmapById(
    context.supabase,
    context.user.id,
    parsedRoadmapId.data,
  )
  if (!roadmap) return error("ROADMAP_NOT_FOUND")
  if (roadmap.project_id !== context.project.id) return error("ROADMAP_NOT_OWNED")
  if (roadmap.status === "accepted")
    return { status: "success", message: "Учебный план уже подтверждён." }
  if (!["draft", "review"].includes(roadmap.status)) return error("ROADMAP_NOT_EDITABLE")

  const { data: latest } = await getLatestRoadmapForProject(
    context.supabase,
    context.user.id,
    context.project.id,
  )
  if (!latest || latest.id !== roadmap.id) {
    revalidateRoadmapPaths(projectId)
    return error("ROADMAP_VERSION_STALE")
  }
  const [nodeResult, edgeResult] = await Promise.all([
    listRoadmapNodes(context.supabase, roadmap.id),
    listRoadmapEdges(context.supabase, roadmap.id),
  ])
  const validation = validateRoadmapGraph({
    nodes: (nodeResult.data ?? []).map((node) => ({
      id: node.id,
      title: node.title,
      type: node.type as RoadmapNodeType,
      orderIndex: node.order_index,
    })),
    edges: (edgeResult.data ?? []).map((edge) => ({
      sourceId: edge.source_node_id,
      targetId: edge.target_node_id,
      type: edge.type as RoadmapEdgeType,
    })),
  })
  if (!validation.valid) return error(validation.issues[0] ?? "Учебный план не прошёл проверку.")
  const { data: outcome, error: acceptError } = await acceptRoadmap(context.supabase, roadmap.id)
  if (acceptError) return error(normalizeAcceptRoadmapError(acceptError.message))
  revalidateRoadmapPaths(projectId)
  return {
    status: "success",
    message:
      outcome === "already_accepted"
        ? "Учебный план уже подтверждён."
        : "Учебный план подтверждён. Первая доступная тема открыта.",
  }
}

function normalizeAcceptRoadmapError(message: string) {
  const known = new Set([
    "ROADMAP_NOT_AUTHENTICATED",
    "ROADMAP_NOT_FOUND",
    "ROADMAP_NOT_OWNED",
    "ROADMAP_NOT_EDITABLE",
    "ROADMAP_VERSION_STALE",
    "ROADMAP_ALREADY_ACCEPTED",
    "ROADMAP_EMPTY",
  ])
  return known.has(message) ? message : "ROADMAP_ACCEPT_FAILED"
}

function isGenerating(metadata: Json) {
  return (
    typeof metadata === "object" &&
    metadata !== null &&
    !Array.isArray(metadata) &&
    metadata.state === "generating"
  )
}

function getRoadmapErrorMessage(cause: unknown, requestId: string) {
  if (cause instanceof AiRouterError) {
    if (cause.code === "AI_USER_DAILY_REQUEST_LIMIT")
      return "Лимит AI-запросов на сегодня исчерпан."
    if (cause.code === "AI_DISABLED") return "AI-ментор временно недоступен."
    if (
      cause.code === "AI_EMPTY_RESPONSE" ||
      cause.code === "AI_INVALID_JSON" ||
      cause.code === "AI_SCHEMA_VALIDATION_FAILED" ||
      cause.code === "AI_ROADMAP_GRAPH_INVALID" ||
      cause.code === "AI_OUTPUT_TRUNCATED"
    )
      return `Не удалось подготовить учебный план. Код обращения: ${requestId.slice(0, 8)}.`
  }
  return `Не удалось создать учебный план. Код обращения: ${requestId.slice(0, 8)}.`
}
