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

import { getProjectErrorMessage } from "./project.errors"
import { projectFormSchema, projectIdSchema } from "./project.schema"
import { toLearningProjectInput } from "./project.service"

export type ProjectActionResult =
  { status: "error"; message: string } | { status: "success"; message: string; projectId?: string }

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
  if (!parsed.success) return { status: "error", message: "Проверьте заполненные поля проекта." }

  const { supabase, user } = await getActionUser()
  if (!user) return { status: "error", message: "Сессия истекла. Войдите снова." }

  const { data, error } = await createLearningProject(
    supabase,
    user.id,
    toLearningProjectInput(parsed.data),
  )
  if (error || !data) return { status: "error", message: getProjectErrorMessage(error) }

  revalidateProjectPages(data.id)
  return { status: "success", message: "Проект создан.", projectId: data.id }
}

export async function updateProjectAction(
  projectId: string,
  input: unknown,
): Promise<ProjectActionResult> {
  const parsedId = projectIdSchema.safeParse(projectId)
  const parsed = projectFormSchema.safeParse(input)
  if (!parsedId.success || !parsed.success)
    return { status: "error", message: "Проверьте заполненные поля проекта." }

  const { supabase, user } = await getActionUser()
  if (!user) return { status: "error", message: "Сессия истекла. Войдите снова." }

  const { data, error } = await updateLearningProject(
    supabase,
    user.id,
    parsedId.data,
    toLearningProjectInput(parsed.data),
  )
  if (error || !data) return { status: "error", message: "Проект не найден или недоступен." }

  revalidateProjectPages(data.id)
  return { status: "success", message: "Изменения сохранены.", projectId: data.id }
}

async function changeProjectState(
  projectId: string,
  action: "pause" | "archive" | "restore" | "delete",
): Promise<ProjectActionResult> {
  const parsedId = projectIdSchema.safeParse(projectId)
  if (!parsedId.success) return { status: "error", message: "Некорректный идентификатор проекта." }

  const { supabase, user } = await getActionUser()
  if (!user) return { status: "error", message: "Сессия истекла. Войдите снова." }

  const { data: project, error: findError } = await getLearningProject(
    supabase,
    user.id,
    parsedId.data,
  )
  if (findError || !project) return { status: "error", message: "Проект не найден или недоступен." }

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
      return { status: "error", message: "Не удалось изменить состояние проекта." }

    revalidateProjectPages(data.id)
    return {
      status: "success",
      projectId: data.id,
      message:
        action === "pause"
          ? "Проект поставлен на паузу."
          : action === "archive"
            ? "Проект перемещён в архив."
            : action === "restore"
              ? "Проект восстановлен как черновик."
              : "Проект удалён.",
    }
  } catch (error) {
    return { status: "error", message: getProjectErrorMessage(error) }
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
