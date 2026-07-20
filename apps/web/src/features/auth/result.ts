import { getMessages } from "@/features/presentation/messages"
import type { Locale } from "@/features/presentation/locale"

export type AuthActionResult =
  | { status: "error"; message: string }
  | { status: "success"; message: string; redirectTo?: string }

type AuthMessageKey = keyof ReturnType<typeof getMessages>["auth"]

const authErrorMessageKeys: Readonly<Record<string, AuthMessageKey>> = {
  invalid_credentials: "invalidCredentials",
  email_not_confirmed: "emailNotConfirmed",
  user_already_exists: "emailExists",
  email_exists: "emailExists",
  weak_password: "weakPassword",
  over_email_send_rate_limit: "emailRateLimited",
  over_request_rate_limit: "requestRateLimited",
  same_password: "samePassword",
  session_not_found: "expiredLink",
}

function getErrorCode(error: unknown) {
  if (typeof error !== "object" || error === null || !("code" in error)) return null
  return typeof error.code === "string" ? error.code : null
}

export function getAuthErrorMessage(
  error: unknown,
  locale: Locale,
  fallback?: AuthMessageKey,
) {
  const code = getErrorCode(error)
  const key = fallback ?? (code ? authErrorMessageKeys[code] : undefined) ?? "operationFailed"
  return getMessages(locale).auth[key]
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
