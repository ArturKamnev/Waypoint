"use client"

import { serializeLocaleCookie } from "./cookie"
import { type Locale } from "./config"

/** Keeps the first rendered document in sync before the router refreshes it. */
export function setDocumentLocale(locale: Locale) {
  document.documentElement.lang = locale
}

/** Fallback cookie writer used only while a Server Action is unavailable. */
export function setLocaleCookieInBrowser(locale: Locale) {
  document.cookie = serializeLocaleCookie(locale, window.location.protocol === "https:")
}
