"use client"

import { useEffect } from "react"

import { LOCALE_COOKIE, localeCookie, type Locale } from "../locale"

/**
 * Persists only an automatic first choice.  A pre-existing user choice is
 * deliberately never overwritten, including after a profile-language change.
 */
export function LocalePreference({ locale }: { locale: Locale }) {
  useEffect(() => {
    const hasLocaleCookie = document.cookie
      .split(";")
      .some((item) => item.trim().startsWith(`${LOCALE_COOKIE}=`))

    if (!hasLocaleCookie) {
      document.cookie = localeCookie(locale, window.location.protocol === "https:")
    }
    document.documentElement.lang = locale
  }, [locale])

  return null
}
