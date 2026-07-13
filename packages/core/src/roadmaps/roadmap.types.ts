export const ROADMAP_NODE_TYPES = [
  "foundation",
  "theory",
  "practice",
  "project",
  "checkpoint",
] as const
export type RoadmapNodeType = (typeof ROADMAP_NODE_TYPES)[number]

export const ROADMAP_EDGE_TYPES = ["required", "recommended"] as const
export type RoadmapEdgeType = (typeof ROADMAP_EDGE_TYPES)[number]

export const ROADMAP_NODE_STATUSES = ["locked", "available", "in_progress", "passed"] as const
export type RoadmapNodeStatus = (typeof ROADMAP_NODE_STATUSES)[number]

export const ROADMAP_STATUSES = ["draft", "review", "accepted", "archived"] as const
export type RoadmapStatus = (typeof ROADMAP_STATUSES)[number]

export const ROADMAP_DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const
export type RoadmapDifficulty = (typeof ROADMAP_DIFFICULTIES)[number]

export interface RoadmapGraphNode<TId extends string = string> {
  id: TId
  title: string
  type: RoadmapNodeType
  orderIndex: number
}

export interface RoadmapGraphEdge<TId extends string = string> {
  sourceId: TId
  targetId: TId
  type: RoadmapEdgeType
}

export interface RoadmapGraph<TId extends string = string> {
  nodes: readonly RoadmapGraphNode<TId>[]
  edges: readonly RoadmapGraphEdge<TId>[]
}
