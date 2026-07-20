export const LOCALE_COOKIE = "waypoint-locale"

export const SUPPORTED_LOCALES = ["ru", "en"] as const

export type Locale = (typeof SUPPORTED_LOCALES)[number]

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "ru" || value === "en"
}

export function resolveLocale(value: string | null | undefined): Locale {
  return isLocale(value) ? value : "ru"
}

export const localeNames: Record<Locale, Record<Locale, string>> = {
  ru: { ru: "Русский", en: "Английский" },
  en: { ru: "Russian", en: "English" },
}
