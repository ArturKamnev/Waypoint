"use server"

import { cookies } from "next/headers"

import { localeCookieOptions } from "./cookie"
import { isLocale, LOCALE_COOKIE, type Locale } from "./config"

/** Persists an explicit UI-language choice without touching learner content. */
export async function setCurrentLocale(locale: Locale): Promise<void> {
  if (!isLocale(locale)) throw new Error("Invalid locale")

  const cookieStore = await cookies()
  cookieStore.set(LOCALE_COOKIE, locale, localeCookieOptions)
}
