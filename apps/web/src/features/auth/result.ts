export type AuthActionResult =
  { status: "error"; message: string } | { status: "success"; message: string; redirectTo?: string }

const authErrorMessages: Readonly<Record<string, string>> = {
  invalid_credentials: "Неверный email или пароль.",
  email_not_confirmed: "Сначала подтвердите email по ссылке из письма.",
  user_already_exists: "Аккаунт с таким email уже существует.",
  email_exists: "Аккаунт с таким email уже существует.",
  weak_password: "Пароль не соответствует требованиям безопасности.",
  over_email_send_rate_limit: "Слишком много писем. Повторите попытку немного позже.",
  over_request_rate_limit: "Слишком много попыток. Повторите позже.",
  same_password: "Новый пароль должен отличаться от текущего.",
  session_not_found: "Сессия истекла. Запросите новую ссылку.",
}

function getErrorCode(error: unknown) {
  if (typeof error !== "object" || error === null || !("code" in error)) return null
  return typeof error.code === "string" ? error.code : null
}

export function getAuthErrorMessage(error: unknown) {
  const code = getErrorCode(error)
  return code
    ? (authErrorMessages[code] ?? "Не удалось выполнить операцию. Повторите позже.")
    : "Не удалось выполнить операцию. Повторите позже."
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
