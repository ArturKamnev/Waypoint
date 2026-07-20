export type ProjectActionCode =
  | "PROJECT_VALIDATION_FAILED" | "AUTH_SESSION_EXPIRED" | "PROJECT_CREATE_FAILED"
  | "PROJECT_NOT_FOUND" | "PROJECT_ID_INVALID" | "PROJECT_STATE_FAILED"
  | "PROJECT_CREATED" | "PROJECT_UPDATED" | "PROJECT_PAUSED" | "PROJECT_ARCHIVED"
  | "PROJECT_RESTORED" | "PROJECT_DELETED"

export type ProjectActionResult =
  | { status: "error"; code: ProjectActionCode }
  | { status: "success"; code: ProjectActionCode; projectId?: string }
