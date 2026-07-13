import { ProjectStateError } from "@learn2future/core"

export function getProjectErrorMessage(error: unknown) {
  if (error instanceof ProjectStateError) return error.message
  return "Не удалось сохранить изменения. Повторите попытку позже."
}
