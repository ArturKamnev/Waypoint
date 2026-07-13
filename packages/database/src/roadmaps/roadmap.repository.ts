import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database, Json, Roadmap, RoadmapEdge, RoadmapNode } from "../types"

const roadmapColumns =
  "id, project_id, user_id, version, status, title, description, estimated_weeks, generation_metadata, created_at, updated_at, accepted_at" as const
const nodeColumns =
  "id, roadmap_id, title, description, learning_outcome, difficulty, estimated_minutes, type, order_index, position_x, position_y, status, created_at, updated_at" as const
const edgeColumns = "id, roadmap_id, source_node_id, target_node_id, type, created_at" as const

export interface CreateRoadmapInput {
  projectId: string
  userId: string
  version: number
  title: string
  description: string
  estimatedWeeks: number
  generationMetadata: Json
}

export interface CreateRoadmapNodeInput {
  roadmapId: string
  title: string
  description: string
  learningOutcome: string
  difficulty: string
  estimatedMinutes: number
  type: string
  orderIndex: number
  positionX: number
  positionY: number
  status?: string
}

export interface CreateRoadmapEdgeInput {
  roadmapId: string
  sourceNodeId: string
  targetNodeId: string
  type: string
}

export async function getLatestRoadmapForProject(
  client: SupabaseClient<Database>,
  userId: string,
  projectId: string,
) {
  return client
    .from("roadmaps")
    .select(roadmapColumns)
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle<Roadmap>()
}

export async function getRoadmapById(
  client: SupabaseClient<Database>,
  userId: string,
  roadmapId: string,
) {
  return client
    .from("roadmaps")
    .select(roadmapColumns)
    .eq("id", roadmapId)
    .eq("user_id", userId)
    .maybeSingle<Roadmap>()
}

export async function listRoadmapNodes(client: SupabaseClient<Database>, roadmapId: string) {
  return client
    .from("roadmap_nodes")
    .select(nodeColumns)
    .eq("roadmap_id", roadmapId)
    .order("order_index", { ascending: true })
    .returns<RoadmapNode[]>()
}

export async function listRoadmapEdges(client: SupabaseClient<Database>, roadmapId: string) {
  return client
    .from("roadmap_edges")
    .select(edgeColumns)
    .eq("roadmap_id", roadmapId)
    .returns<RoadmapEdge[]>()
}

export async function createRoadmap(client: SupabaseClient<Database>, input: CreateRoadmapInput) {
  return client
    .from("roadmaps")
    .insert({
      project_id: input.projectId,
      user_id: input.userId,
      version: input.version,
      title: input.title,
      description: input.description,
      estimated_weeks: input.estimatedWeeks,
      generation_metadata: input.generationMetadata,
    })
    .select(roadmapColumns)
    .single<Roadmap>()
}

export async function updateRoadmapFromServer(
  client: SupabaseClient<Database>,
  roadmapId: string,
  values: Pick<
    Database["public"]["Tables"]["roadmaps"]["Update"],
    "title" | "description" | "estimated_weeks" | "generation_metadata" | "status" | "accepted_at"
  >,
) {
  return client
    .from("roadmaps")
    .update(values)
    .eq("id", roadmapId)
    .select(roadmapColumns)
    .single<Roadmap>()
}

export async function updateEditableRoadmap(
  client: SupabaseClient<Database>,
  userId: string,
  projectId: string,
  roadmapId: string,
  values: Pick<Database["public"]["Tables"]["roadmaps"]["Update"], "title" | "description">,
) {
  return client
    .from("roadmaps")
    .update(values)
    .eq("id", roadmapId)
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .in("status", ["draft", "review"])
    .select(roadmapColumns)
    .maybeSingle<Roadmap>()
}

export async function archiveRoadmapFromServer(
  client: SupabaseClient<Database>,
  roadmapId: string,
) {
  return updateRoadmapFromServer(client, roadmapId, { status: "archived" })
}

export async function replaceRoadmapGraphFromServer(
  client: SupabaseClient<Database>,
  roadmapId: string,
  nodes: readonly CreateRoadmapNodeInput[],
  edgesByNodeIndex: readonly { sourceIndex: number; targetIndex: number; type: string }[],
) {
  const { error: edgeDeleteError } = await client
    .from("roadmap_edges")
    .delete()
    .eq("roadmap_id", roadmapId)
  if (edgeDeleteError) return { error: edgeDeleteError }
  const { error: nodeDeleteError } = await client
    .from("roadmap_nodes")
    .delete()
    .eq("roadmap_id", roadmapId)
  if (nodeDeleteError) return { error: nodeDeleteError }
  const { data: insertedNodes, error: nodeInsertError } = await client
    .from("roadmap_nodes")
    .insert(
      nodes.map((node) => ({
        roadmap_id: node.roadmapId,
        title: node.title,
        description: node.description,
        learning_outcome: node.learningOutcome,
        difficulty: node.difficulty,
        estimated_minutes: node.estimatedMinutes,
        type: node.type,
        order_index: node.orderIndex,
        position_x: node.positionX,
        position_y: node.positionY,
        status: node.status ?? "locked",
      })),
    )
    .select(nodeColumns)
    .returns<RoadmapNode[]>()
  if (nodeInsertError || !insertedNodes)
    return { error: nodeInsertError ?? new Error("Nodes were not created") }
  const edges = edgesByNodeIndex.map((edge) => {
    const sourceNode = insertedNodes[edge.sourceIndex]
    const targetNode = insertedNodes[edge.targetIndex]
    if (!sourceNode || !targetNode) throw new Error("Edge references an unknown node index")
    return {
      roadmap_id: roadmapId,
      source_node_id: sourceNode.id,
      target_node_id: targetNode.id,
      type: edge.type,
    }
  })
  if (edges.length === 0) return { data: insertedNodes, error: null }
  const { error: edgeInsertError } = await client.from("roadmap_edges").insert(edges)
  return { data: insertedNodes, error: edgeInsertError }
}

export async function createEditableRoadmapNode(
  client: SupabaseClient<Database>,
  input: CreateRoadmapNodeInput,
) {
  return client
    .from("roadmap_nodes")
    .insert({
      roadmap_id: input.roadmapId,
      title: input.title,
      description: input.description,
      learning_outcome: input.learningOutcome,
      difficulty: input.difficulty,
      estimated_minutes: input.estimatedMinutes,
      type: input.type,
      order_index: input.orderIndex,
      position_x: input.positionX,
      position_y: input.positionY,
      status: input.status ?? "locked",
    })
    .select(nodeColumns)
    .single<RoadmapNode>()
}

export async function updateEditableRoadmapNode(
  client: SupabaseClient<Database>,
  roadmapId: string,
  nodeId: string,
  values: Pick<
    Database["public"]["Tables"]["roadmap_nodes"]["Update"],
    | "title"
    | "description"
    | "learning_outcome"
    | "difficulty"
    | "estimated_minutes"
    | "type"
    | "order_index"
    | "position_x"
    | "position_y"
  >,
) {
  return client
    .from("roadmap_nodes")
    .update(values)
    .eq("id", nodeId)
    .eq("roadmap_id", roadmapId)
    .select(nodeColumns)
    .maybeSingle<RoadmapNode>()
}

/** Persists a completed canvas drag without rewriting the other editable node fields. */
export async function updateEditableRoadmapNodePosition(
  client: SupabaseClient<Database>,
  roadmapId: string,
  nodeId: string,
  position: { position_x: number; position_y: number },
) {
  return client
    .from("roadmap_nodes")
    .update(position)
    .eq("id", nodeId)
    .eq("roadmap_id", roadmapId)
    .select("id, position_x, position_y")
    .maybeSingle<Pick<RoadmapNode, "id" | "position_x" | "position_y">>()
}

export async function deleteEditableRoadmapNode(
  client: SupabaseClient<Database>,
  roadmapId: string,
  nodeId: string,
) {
  return client
    .from("roadmap_nodes")
    .delete()
    .eq("id", nodeId)
    .eq("roadmap_id", roadmapId)
    .select("id")
    .maybeSingle()
}

export async function createEditableRoadmapEdge(
  client: SupabaseClient<Database>,
  input: CreateRoadmapEdgeInput,
) {
  return client
    .from("roadmap_edges")
    .insert({
      roadmap_id: input.roadmapId,
      source_node_id: input.sourceNodeId,
      target_node_id: input.targetNodeId,
      type: input.type,
    })
    .select(edgeColumns)
    .single<RoadmapEdge>()
}

export async function deleteEditableRoadmapEdge(
  client: SupabaseClient<Database>,
  roadmapId: string,
  edgeId: string,
) {
  return client
    .from("roadmap_edges")
    .delete()
    .eq("id", edgeId)
    .eq("roadmap_id", roadmapId)
    .select("id")
    .maybeSingle()
}

export async function acceptRoadmap(client: SupabaseClient<Database>, roadmapId: string) {
  return client.rpc("accept_roadmap", { p_roadmap_id: roadmapId })
}
