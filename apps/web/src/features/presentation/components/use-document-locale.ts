"use client"

import { createContext, createElement, useContext, type ReactNode } from "react"

import { getMessages } from "@/features/presentation/messages"
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config"

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE)

/** Carries the canonical server-resolved locale into client-only error and loading boundaries. */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return createElement(LocaleContext.Provider, { value: locale }, children)
}

export function useDocumentLocale(): Locale {
  return useContext(LocaleContext)
}

export function useDocumentMessages() {
  return getMessages(useDocumentLocale())
}
