import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database, Json, Lesson, Roadmap, RoadmapNode } from "../types"

const lessonColumns =
  "id, project_id, roadmap_id, node_id, user_id, status, title, content, content_locale, prompt_version, model, provider, ai_request_id, generation_version, generation_started_at, generation_completed_at, failure_code, attempt_count, created_at, updated_at" as const

export async function getAcceptedRoadmapForProject(
  client: SupabaseClient<Database>,
  userId: string,
  projectId: string,
) {
  return client
    .from("roadmaps")
    .select(
      "id, project_id, user_id, version, status, title, description, estimated_weeks, generation_metadata, created_at, updated_at, accepted_at",
    )
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .eq("status", "accepted")
    .maybeSingle<Roadmap>()
}
export async function getRoadmapNode(
  client: SupabaseClient<Database>,
  roadmapId: string,
  nodeId: string,
) {
  return client
    .from("roadmap_nodes")
    .select(
      "id, roadmap_id, title, description, learning_outcome, difficulty, estimated_minutes, type, order_index, position_x, position_y, status, created_at, updated_at",
    )
    .eq("roadmap_id", roadmapId)
    .eq("id", nodeId)
    .maybeSingle<RoadmapNode>()
}
export async function getLatestLessonForNode(
  client: SupabaseClient<Database>,
  userId: string,
  projectId: string,
  roadmapId: string,
  nodeId: string,
) {
  return client
    .from("lessons")
    .select(lessonColumns)
    .eq("user_id", userId)
    .eq("project_id", projectId)
    .eq("roadmap_id", roadmapId)
    .eq("node_id", nodeId)
    .order("generation_version", { ascending: false })
    .limit(1)
    .maybeSingle<Lesson>()
}
export async function createLessonReservation(
  client: SupabaseClient<Database>,
  input: {
    projectId: string
    roadmapId: string
    nodeId: string
    userId: string
    title: string
    promptVersion: string
    requestId: string
    generationVersion: number
  },
) {
  return client
    .from("lessons")
    .insert({
      project_id: input.projectId,
      roadmap_id: input.roadmapId,
      node_id: input.nodeId,
      user_id: input.userId,
      title: input.title,
      prompt_version: input.promptVersion,
      ai_request_id: input.requestId,
      generation_version: input.generationVersion,
      status: "generating",
      generation_started_at: new Date().toISOString(),
      attempt_count: 1,
    })
    .select(lessonColumns)
    .single<Lesson>()
}
export async function updateLessonFromServer(
  client: SupabaseClient<Database>,
  lessonId: string,
  values: Partial<
    Pick<
      Database["public"]["Tables"]["lessons"]["Update"],
      | "status"
      | "title"
      | "content"
      | "content_locale"
      | "model"
      | "provider"
      | "ai_request_id"
      | "generation_started_at"
      | "generation_completed_at"
      | "failure_code"
      | "attempt_count"
    >
  >,
) {
  return client
    .from("lessons")
    .update(values)
    .eq("id", lessonId)
    .select(lessonColumns)
    .single<Lesson>()
}
export async function archiveLessonFromServer(client: SupabaseClient<Database>, lessonId: string) {
  return updateLessonFromServer(client, lessonId, { status: "archived" })
}
export async function markRoadmapNodeInProgressFromServer(
  client: SupabaseClient<Database>,
  roadmapId: string,
  nodeId: string,
) {
  return client
    .from("roadmap_nodes")
    .update({ status: "in_progress" })
    .eq("roadmap_id", roadmapId)
    .eq("id", nodeId)
    .eq("status", "available")
    .select("id")
    .maybeSingle()
}
export function lessonContentAsJson(content: unknown): Json {
  return content as Json
}
