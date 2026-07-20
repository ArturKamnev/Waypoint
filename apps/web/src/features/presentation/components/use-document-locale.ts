"use client"

import { getMessages } from "@/features/presentation/messages"
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/config"

/** RootLayout renders the canonical locale into `html lang`; client fallbacks read that value. */
export function useDocumentLocale(): Locale {
  if (typeof document === "undefined") return DEFAULT_LOCALE
  const locale = document.documentElement.lang
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}

export function useDocumentMessages() {
  return getMessages(useDocumentLocale())
}
