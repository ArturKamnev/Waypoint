/**
 * The single source of truth for the interface locale.  Keep this separate
 * from learning-content language: changing the UI never asks an AI provider
 * to translate a learner's saved work.
 */
export const LOCALE_COOKIE = "waypoint_locale"
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

export const SUPPORTED_LOCALES = ["ru", "en"] as const

export type Locale = (typeof SUPPORTED_LOCALES)[number]

export const localeNames: Record<Locale, Record<Locale, string>> = {
  ru: { ru: "Русский", en: "Английский" },
  en: { ru: "Russian", en: "English" },
}

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "ru" || value === "en"
}

export function localeFromAcceptLanguage(value: string | null | undefined): Locale | null {
  if (!value) return null

  for (const item of value.split(",")) {
    const language = item.trim().split(";", 1)[0]?.toLowerCase()
    if (language === "ru" || language?.startsWith("ru-")) return "ru"
    if (language === "en" || language?.startsWith("en-")) return "en"
  }

  return null
}

/** Cookie → saved profile preference → browser preference → English. */
type LocaleResolutionInput = {
  cookie?: string | null | undefined
  profileLanguage?: string | null | undefined
  acceptLanguage?: string | null | undefined
}

export function resolveLocale(input: LocaleResolutionInput | string | null | undefined = {}): Locale {
  // Accepting the former string signature keeps independently built routes
  // source-compatible while they move to the explicit resolver contract.
  const { cookie, profileLanguage, acceptLanguage } =
    typeof input === "string" || input === null ? { cookie: input } : input

  return (
    (isLocale(cookie) && cookie) ||
    (isLocale(profileLanguage) && profileLanguage) ||
    localeFromAcceptLanguage(acceptLanguage) ||
    "en"
  )
}

export function localeCookie(value: Locale, secure: boolean) {
  return `${LOCALE_COOKIE}=${value}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure ? "; Secure" : ""}`
}
