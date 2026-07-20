"use server"

import { revalidatePath } from "next/cache"

import {
  createLearningProject,
  getLearningProject,
  updateLearningProject,
  updateLearningProjectState,
} from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"
import {
  getArchiveStatus,
  getPauseStatus,
  getRestoredStatus,
  type ProjectStatus,
} from "@learn2future/core"

import { projectFormSchema, projectIdSchema } from "./project.schema"
import { toLearningProjectInput } from "./project.service"

export type ProjectActionCode =
  | "PROJECT_VALIDATION_FAILED" | "AUTH_SESSION_EXPIRED" | "PROJECT_CREATE_FAILED"
  | "PROJECT_NOT_FOUND" | "PROJECT_ID_INVALID" | "PROJECT_STATE_FAILED"
  | "PROJECT_CREATED" | "PROJECT_UPDATED" | "PROJECT_PAUSED" | "PROJECT_ARCHIVED"
  | "PROJECT_RESTORED" | "PROJECT_DELETED"
export type ProjectActionResult =
  | { status: "error"; code: ProjectActionCode }
  | { status: "success"; code: ProjectActionCode; projectId?: string }

async function getActionUser() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return { supabase, user }
}

function revalidateProjectPages(projectId?: string) {
  revalidatePath("/dashboard")
  revalidatePath("/projects")
  if (projectId) {
    revalidatePath(`/projects/${projectId}`)
    revalidatePath(`/projects/${projectId}/setup`)
    revalidatePath(`/projects/${projectId}/roadmap`)
  }
}

export async function createProjectAction(input: unknown): Promise<ProjectActionResult> {
  const parsed = projectFormSchema.safeParse(input)
  if (!parsed.success) return { status: "error", code: "PROJECT_VALIDATION_FAILED" }

  const { supabase, user } = await getActionUser()
  if (!user) return { status: "error", code: "AUTH_SESSION_EXPIRED" }

  const { data, error } = await createLearningProject(
    supabase,
    user.id,
    toLearningProjectInput(parsed.data),
  )
  if (error || !data) return { status: "error", code: "PROJECT_CREATE_FAILED" }

  revalidateProjectPages(data.id)
  return { status: "success", code: "PROJECT_CREATED", projectId: data.id }
}

export async function updateProjectAction(
  projectId: string,
  input: unknown,
): Promise<ProjectActionResult> {
  const parsedId = projectIdSchema.safeParse(projectId)
  const parsed = projectFormSchema.safeParse(input)
  if (!parsedId.success || !parsed.success)
    return { status: "error", code: "PROJECT_VALIDATION_FAILED" }

  const { supabase, user } = await getActionUser()
  if (!user) return { status: "error", code: "AUTH_SESSION_EXPIRED" }

  const { data, error } = await updateLearningProject(
    supabase,
    user.id,
    parsedId.data,
    toLearningProjectInput(parsed.data),
  )
  if (error || !data) return { status: "error", code: "PROJECT_NOT_FOUND" }

  revalidateProjectPages(data.id)
  return { status: "success", code: "PROJECT_UPDATED", projectId: data.id }
}

async function changeProjectState(
  projectId: string,
  action: "pause" | "archive" | "restore" | "delete",
): Promise<ProjectActionResult> {
  const parsedId = projectIdSchema.safeParse(projectId)
  if (!parsedId.success) return { status: "error", code: "PROJECT_ID_INVALID" }

  const { supabase, user } = await getActionUser()
  if (!user) return { status: "error", code: "AUTH_SESSION_EXPIRED" }

  const { data: project, error: findError } = await getLearningProject(
    supabase,
    user.id,
    parsedId.data,
  )
  if (findError || !project) return { status: "error", code: "PROJECT_NOT_FOUND" }

  try {
    const status = project.status as ProjectStatus
    const now = new Date().toISOString()
    const values =
      action === "pause"
        ? { status: getPauseStatus(status), archived_at: null, deleted_at: null }
        : action === "archive"
          ? { status: getArchiveStatus(status), archived_at: now, deleted_at: null }
          : action === "restore"
            ? { status: getRestoredStatus(status), archived_at: null, deleted_at: null }
            : { status, archived_at: project.archived_at, deleted_at: now }

    const { data, error } = await updateLearningProjectState(
      supabase,
      user.id,
      parsedId.data,
      values,
    )
    if (error || !data)
      return { status: "error", code: "PROJECT_STATE_FAILED" }

    revalidateProjectPages(data.id)
    return {
      status: "success",
      projectId: data.id,
      code: action === "pause" ? "PROJECT_PAUSED" : action === "archive" ? "PROJECT_ARCHIVED" : action === "restore" ? "PROJECT_RESTORED" : "PROJECT_DELETED",
    }
  } catch {
    return { status: "error", code: "PROJECT_STATE_FAILED" }
  }
}

export async function pauseProjectAction(projectId: string) {
  return changeProjectState(projectId, "pause")
}

export async function archiveProjectAction(projectId: string) {
  return changeProjectState(projectId, "archive")
}

export async function restoreProjectAction(projectId: string) {
  return changeProjectState(projectId, "restore")
}

export async function deleteProjectAction(projectId: string) {
  return changeProjectState(projectId, "delete")
}
