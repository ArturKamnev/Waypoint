"use server"

import { revalidatePath } from "next/cache"

import {
  acceptRoadmap,
  archiveRoadmapFromServer,
  createRoadmap,
  getLatestRoadmapForProject,
  getLearningProject,
  getProjectInterview,
  getRoadmapById,
  listRoadmapEdges,
  listRoadmapNodes,
  replaceRoadmapGraphFromServer,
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
import { getCurrentAiLocale } from "@/features/ai/locale"
import { getLearnerMessages } from "@/i18n/learner"

import { fallbackFailureCode, shouldUseDeterministicFallback } from "../ai/deterministic-fallback"
import { learningProfileOutputSchema } from "../interviews/interview.schemas"
import { projectIdSchema } from "../projects/project.schema"
import { RoadmapFallbackFactory } from "./roadmap-fallback.factory"
import {
  buildRoadmapGenerationInput,
  ROADMAP_PROMPT_VERSION,
  ROADMAP_SCHEMA_VERSION,
} from "./roadmap.prompts"
import {
  roadmapGenerationOutputSchema,
  roadmapIdSchema,
  validateGeneratedRoadmap,
} from "./roadmap.schemas"
import type { RoadmapActionCode, RoadmapActionResult } from "./roadmap.types"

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

function revalidateRoadmapPaths(projectId: string) {
  revalidatePath(`/projects/${projectId}`)
  revalidatePath(`/projects/${projectId}/roadmap`)
  revalidatePath("/dashboard")
}

function error(code: RoadmapActionCode): RoadmapActionResult {
  return { status: "error", code }
}

export async function generateRoadmapAction(
  projectId: string,
  confirmedRegeneration = false,
): Promise<RoadmapActionResult> {
  const context = await getOwnedProject(projectId)
  if (!context) return error("ROADMAP_NOT_FOUND")
  const { project, supabase, user } = context
  const { data: interview } = await getProjectInterview(supabase, user.id, project.id)
  const profile = learningProfileOutputSchema.safeParse(interview?.learning_profile)
  if (!interview || interview.status !== "completed" || !profile.success) {
    return error("ROADMAP_PROFILE_REQUIRED")
  }

  const { data: latest } = await getLatestRoadmapForProject(supabase, user.id, project.id)
  if (latest) {
    const { data: existingNodes } = await listRoadmapNodes(supabase, latest.id)
    const hasNodes = (existingNodes?.length ?? 0) > 0
    if (hasNodes && !confirmedRegeneration) {
      return { status: "confirmation_required" }
    }
    if (!hasNodes && latest.generation_metadata && isGenerating(latest.generation_metadata)) {
      return { status: "success", code: "ROADMAP_GENERATION_IN_PROGRESS" }
    }
  }

  const trustedClient = createServiceSupabaseClient()
  const requestId = crypto.randomUUID()
  const outputLocale = await getCurrentAiLocale(user.id)
  const copy = getLearnerMessages(outputLocale).roadmap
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
      title: copy.generationTitle,
      description: copy.generationDescription,
      estimatedWeeks: 1,
      generationMetadata: {
        state: "generating",
        outputLocale,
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
      if (concurrentRoadmap) return { status: "success", code: "ROADMAP_GENERATION_IN_PROGRESS" }
      throw new Error("Could not reserve roadmap generation")
    }

    const generated = await executeConfiguredStructuredAiTask(
      createSupabaseAiUsageStore(trustedClient),
      {
        userId: user.id,
        projectId: project.id,
        taskType: "roadmap_generation",
        input: buildRoadmapGenerationInput(project, interview, profile.data),
        outputSchema: roadmapGenerationOutputSchema,
        requestId,
        domainValidator: { validate: validateGeneratedRoadmap },
        promptVersion: ROADMAP_PROMPT_VERSION,
        schemaVersion: ROADMAP_SCHEMA_VERSION,
      },
      outputLocale,
    )
    const finalRoadmap = generated.data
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
        outputLocale,
        promptVersion: ROADMAP_PROMPT_VERSION,
        schemaVersion: ROADMAP_SCHEMA_VERSION,
        generationRequestId: generated.requestId,
        actualModel: generated.model,
        reviewRequestId: null,
        reviewApplied: false,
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
    return { status: "success", code: "ROADMAP_GENERATED" }
  } catch (cause) {
    const { data: reserved } = await getLatestRoadmapForProject(supabase, user.id, project.id)
    if (
      reserved &&
      reserved.generation_metadata &&
      isGenerating(reserved.generation_metadata) &&
      shouldUseDeterministicFallback(cause)
    ) {
      try {
        const fallback = RoadmapFallbackFactory.create(
          { project, profile: profile.data },
          outputLocale,
        )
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
            outputLocale,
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
        return { status: "success", code: "ROADMAP_FALLBACK_APPLIED" }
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
    return error(getRoadmapErrorCode(cause))
  }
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
  if (roadmap.status === "accepted") return { status: "success", code: "ROADMAP_ALREADY_ACCEPTED" }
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
  if (!validation.valid) return error("ROADMAP_EMPTY")
  const { data: outcome, error: acceptError } = await acceptRoadmap(context.supabase, roadmap.id)
  if (acceptError) return error(normalizeAcceptRoadmapError(acceptError.message))
  revalidateRoadmapPaths(projectId)
  return { status: "success", code: outcome === "already_accepted" ? "ROADMAP_ALREADY_ACCEPTED" : "ROADMAP_ACCEPTED" }
}

function normalizeAcceptRoadmapError(message: string): RoadmapActionCode {
  if (message === "ROADMAP_NOT_FOUND" || message === "ROADMAP_NOT_OWNED" || message === "ROADMAP_NOT_EDITABLE" || message === "ROADMAP_VERSION_STALE" || message === "ROADMAP_ALREADY_ACCEPTED" || message === "ROADMAP_EMPTY") return message
  return "ROADMAP_ACCEPT_FAILED"
}

function isGenerating(metadata: Json) {
  return (
    typeof metadata === "object" &&
    metadata !== null &&
    !Array.isArray(metadata) &&
    metadata.state === "generating"
  )
}

function getRoadmapErrorCode(cause: unknown): RoadmapActionCode {
  if (cause instanceof AiRouterError) {
    if (cause.code === "AI_USER_DAILY_REQUEST_LIMIT")
      return "ROADMAP_GENERATION_FAILED"
    if (cause.code === "AI_DISABLED") return "ROADMAP_GENERATION_FAILED"
    if (
      cause.code === "AI_EMPTY_RESPONSE" ||
      cause.code === "AI_INVALID_JSON" ||
      cause.code === "AI_SCHEMA_VALIDATION_FAILED" ||
      cause.code === "AI_ROADMAP_GRAPH_INVALID" ||
      cause.code === "AI_OUTPUT_TRUNCATED"
    )
      return "ROADMAP_GENERATION_FAILED"
  }
  return "ROADMAP_GENERATION_FAILED"
}
