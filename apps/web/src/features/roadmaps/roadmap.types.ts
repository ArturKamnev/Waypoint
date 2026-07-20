import type { Roadmap, RoadmapEdge, RoadmapNode } from "@learn2future/database"
import type {
  RoadmapEdgeType,
  RoadmapNodeStatus,
  RoadmapNodeType,
  RoadmapStatus,
} from "@learn2future/core"

export interface RoadmapNodeView {
  id: string
  title: string
  description: string
  learningOutcome: string
  difficulty: string
  estimatedMinutes: number
  type: RoadmapNodeType
  orderIndex: number
  positionX: number
  positionY: number
  status: RoadmapNodeStatus
}

export interface RoadmapEdgeView {
  id: string
  sourceNodeId: string
  targetNodeId: string
  type: RoadmapEdgeType
}

export interface RoadmapView {
  id: string
  projectId: string
  version: number
  status: RoadmapStatus
  title: string
  description: string
  estimatedWeeks: number
  acceptedAt: string | null
  generationState: "ready" | "generating" | "error"
  nodes: RoadmapNodeView[]
  edges: RoadmapEdgeView[]
}

export type RoadmapActionCode =
  | "ROADMAP_NOT_FOUND" | "ROADMAP_PROFILE_REQUIRED" | "ROADMAP_GENERATION_IN_PROGRESS"
  | "ROADMAP_GENERATED" | "ROADMAP_FALLBACK_APPLIED" | "ROADMAP_GENERATION_FAILED"
  | "ROADMAP_ALREADY_ACCEPTED" | "ROADMAP_ACCEPTED" | "ROADMAP_ACCEPT_FAILED"
  | "ROADMAP_NOT_OWNED" | "ROADMAP_NOT_EDITABLE" | "ROADMAP_VERSION_STALE" | "ROADMAP_EMPTY"

export type RoadmapActionResult =
  | { status: "success"; code: RoadmapActionCode }
  | { status: "confirmation_required" }
  | { status: "error"; code: RoadmapActionCode }

export function toRoadmapView(
  roadmap: Roadmap,
  nodes: RoadmapNode[],
  edges: RoadmapEdge[],
): RoadmapView {
  const metadata = roadmap.generation_metadata
  const state =
    typeof metadata === "object" && metadata !== null && !Array.isArray(metadata)
      ? metadata.state
      : undefined
  return {
    id: roadmap.id,
    projectId: roadmap.project_id,
    version: roadmap.version,
    status: roadmap.status as RoadmapStatus,
    title: roadmap.title,
    description: roadmap.description,
    estimatedWeeks: roadmap.estimated_weeks,
    acceptedAt: roadmap.accepted_at,
    generationState: state === "generating" || state === "error" ? state : "ready",
    nodes: nodes.map((node) => ({
      id: node.id,
      title: node.title,
      description: node.description,
      learningOutcome: node.learning_outcome,
      difficulty: node.difficulty,
      estimatedMinutes: node.estimated_minutes,
      type: node.type as RoadmapNodeType,
      orderIndex: node.order_index,
      positionX: node.position_x,
      positionY: node.position_y,
      status: node.status as RoadmapNodeStatus,
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      sourceNodeId: edge.source_node_id,
      targetNodeId: edge.target_node_id,
      type: edge.type as RoadmapEdgeType,
    })),
  }
}
