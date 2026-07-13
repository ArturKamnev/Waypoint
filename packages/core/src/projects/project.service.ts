import type { ProjectStatus } from "./project.types"
import { ProjectStateError } from "./project.errors"

export function getPauseStatus(status: ProjectStatus): ProjectStatus {
  if (status === "archived" || status === "completed") {
    throw new ProjectStateError("Этот проект нельзя поставить на паузу.")
  }

  return "paused"
}

export function getArchiveStatus(status: ProjectStatus): ProjectStatus {
  if (status === "archived") {
    throw new ProjectStateError("Проект уже находится в архиве.")
  }

  return "archived"
}

export function getRestoredStatus(status: ProjectStatus): ProjectStatus {
  if (status !== "archived") {
    throw new ProjectStateError("Восстановить можно только архивный проект.")
  }

  return "draft"
}
