import type { SupabaseClient } from "@supabase/supabase-js"

import type { LearningProjectInput, ProjectStatus } from "@learn2future/core"

import type { Database, LearningProject } from "../types"

const projectColumns =
  "id, user_id, title, raw_goal, direction, current_level, weekly_hours, status, progress_percent, created_at, updated_at, archived_at, deleted_at" as const

export interface ProjectListFilters {
  query?: string
  status?: ProjectStatus | "all"
  includeArchived?: boolean
}

export async function listLearningProjects(
  client: SupabaseClient<Database>,
  userId: string,
  filters: ProjectListFilters = {},
) {
  let query = client
    .from("learning_projects")
    .select(projectColumns)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false })

  if (!filters.includeArchived) query = query.neq("status", "archived")
  if (filters.status && filters.status !== "all") query = query.eq("status", filters.status)
  if (filters.query) query = query.ilike("title", `%${filters.query}%`)

  return query.returns<LearningProject[]>()
}

export async function listActiveLearningProjects(client: SupabaseClient<Database>, userId: string) {
  return client
    .from("learning_projects")
    .select(projectColumns)
    .eq("user_id", userId)
    .eq("status", "active")
    .is("deleted_at", null)
    .order("updated_at", { ascending: false })
    .returns<LearningProject[]>()
}

export async function getLearningProject(
  client: SupabaseClient<Database>,
  userId: string,
  projectId: string,
) {
  return client
    .from("learning_projects")
    .select(projectColumns)
    .eq("id", projectId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .maybeSingle<LearningProject>()
}

export async function createLearningProject(
  client: SupabaseClient<Database>,
  userId: string,
  input: LearningProjectInput,
) {
  return client
    .from("learning_projects")
    .insert({
      user_id: userId,
      title: input.title,
      raw_goal: input.rawGoal,
      direction: input.direction,
      current_level: input.currentLevel,
      weekly_hours: input.weeklyHours,
      status: "draft",
    })
    .select(projectColumns)
    .single<LearningProject>()
}

export async function updateLearningProject(
  client: SupabaseClient<Database>,
  userId: string,
  projectId: string,
  input: LearningProjectInput,
) {
  return client
    .from("learning_projects")
    .update({
      title: input.title,
      raw_goal: input.rawGoal,
      direction: input.direction,
      current_level: input.currentLevel,
      weekly_hours: input.weeklyHours,
    })
    .eq("id", projectId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .select(projectColumns)
    .maybeSingle<LearningProject>()
}

export async function updateLearningProjectState(
  client: SupabaseClient<Database>,
  userId: string,
  projectId: string,
  values: Pick<
    Database["public"]["Tables"]["learning_projects"]["Update"],
    "status" | "archived_at" | "deleted_at"
  >,
) {
  return client
    .from("learning_projects")
    .update(values)
    .eq("id", projectId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .select(projectColumns)
    .maybeSingle<LearningProject>()
}
