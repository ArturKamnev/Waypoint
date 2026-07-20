import "server-only"

import { cookies, headers } from "next/headers"

import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALE_COOKIE,
  localeFromAcceptLanguage,
  type Locale,
} from "./config"

export type LocaleResolutionOptions = {
  /** Pass the persisted profile preference when it is already loaded. */
  profileLanguage?: string | null | undefined
}

/**
 * Resolves the UI locale in one canonical order: cookie, profile, browser,
 * then English. This helper never writes a cookie, so it can safely be used
 * during Server Component rendering.
 */
export async function getCurrentLocale({ profileLanguage }: LocaleResolutionOptions = {}): Promise<Locale> {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()])
  const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value

  return (
    (isLocale(cookieLocale) && cookieLocale) ||
    (isLocale(profileLanguage) && profileLanguage) ||
    localeFromAcceptLanguage(requestHeaders.get("accept-language")) ||
    DEFAULT_LOCALE
  )
}
