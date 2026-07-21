export type AuthActionResult =
  | { status: "error"; code: AuthResultCode }
  | { status: "success"; code: AuthResultCode; redirectTo?: string }

export type AuthResultCode =
  | "INVALID_CREDENTIALS"
  | "EMAIL_NOT_CONFIRMED"
  | "EMAIL_EXISTS"
  | "WEAK_PASSWORD"
  | "EMAIL_RATE_LIMITED"
  | "REQUEST_RATE_LIMITED"
  | "SAME_PASSWORD"
  | "AUTH_LINK_EXPIRED"
  | "AUTH_OPERATION_FAILED"
  | "AUTH_SIGN_UP_INVALID"
  | "AUTH_SIGN_IN_INVALID"
  | "AUTH_EMAIL_INVALID"
  | "AUTH_PASSWORD_INVALID"
  | "AUTH_ACCOUNT_CREATED"
  | "AUTH_CONFIRMATION_SENT"
  | "AUTH_SIGNED_IN"
  | "AUTH_RECOVERY_SENT"
  | "AUTH_PASSWORD_UPDATED"
  | "AUTH_SIGNED_OUT"

const authErrorCodes: Readonly<Record<string, AuthResultCode>> = {
  invalid_credentials: "INVALID_CREDENTIALS",
  email_not_confirmed: "EMAIL_NOT_CONFIRMED",
  user_already_exists: "EMAIL_EXISTS",
  email_exists: "EMAIL_EXISTS",
  weak_password: "WEAK_PASSWORD",
  over_email_send_rate_limit: "EMAIL_RATE_LIMITED",
  over_request_rate_limit: "REQUEST_RATE_LIMITED",
  same_password: "SAME_PASSWORD",
  session_not_found: "AUTH_LINK_EXPIRED",
}

function getErrorCode(error: unknown) {
  if (typeof error !== "object" || error === null || !("code" in error)) return null
  return typeof error.code === "string" ? error.code : null
}

export function getAuthErrorCode(error: unknown, fallback?: AuthResultCode): AuthResultCode {
  const code = getErrorCode(error)
  return fallback ?? (code ? authErrorCodes[code] : undefined) ?? "AUTH_OPERATION_FAILED"
}

const allowedRedirects = new Set([
  "/dashboard",
  "/settings/profile",
  "/projects",
  "/projects/new",
  "/auth/update-password",
])
const projectPathPattern = /^\/projects\/[0-9a-f-]{36}$/i

export function getSafeRedirectPath(value: string | null | undefined, fallback = "/dashboard") {
  return value && (allowedRedirects.has(value) || projectPathPattern.test(value)) ? value : fallback
}
