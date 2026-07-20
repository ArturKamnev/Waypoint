export const LOCALE_COOKIE = "waypoint_locale"
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

export const SUPPORTED_LOCALES = ["ru", "en"] as const

export type Locale = (typeof SUPPORTED_LOCALES)[number]

export const DEFAULT_LOCALE: Locale = "en"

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
