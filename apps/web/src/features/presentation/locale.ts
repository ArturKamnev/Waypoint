/**
 * The single source of truth for the interface locale.  Keep this separate
 * from learning-content language: changing the UI never asks an AI provider
 * to translate a learner's saved work.
 */
export {
  DEFAULT_LOCALE,
  isLocale,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  localeFromAcceptLanguage,
  SUPPORTED_LOCALES,
  type Locale,
} from "@/i18n/config"

import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  localeFromAcceptLanguage,
  type Locale,
} from "@/i18n/config"

export const localeNames: Record<Locale, Record<Locale, string>> = {
  ru: { ru: "Русский", en: "Английский" },
  en: { ru: "Russian", en: "English" },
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
    DEFAULT_LOCALE
  )
}

export function localeCookie(value: Locale, secure: boolean) {
  return `${LOCALE_COOKIE}=${value}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure ? "; Secure" : ""}`
}
