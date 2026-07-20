"use client"

import { useEffect } from "react"

import { setCurrentLocale } from "@/i18n/actions"
import { setDocumentLocale } from "@/i18n/client"
import { LOCALE_COOKIE, type Locale } from "@/i18n/config"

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
      void setCurrentLocale(locale)
    }
    setDocumentLocale(locale)
  }, [locale])

  return null
}
