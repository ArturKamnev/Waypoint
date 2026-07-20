import "server-only"

import { cache } from "react"

import { getProfile } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"
import type { AiTaskInput } from "@learn2future/ai/server"

import type { Locale } from "@/features/presentation/locale"

export const getCurrentLocale = cache(async (userId: string): Promise<Locale> => {
  const supabase = await createServerSupabaseClient()
  const { data: profile } = await getProfile(supabase, userId)
  return profile?.language === "en" ? "en" : "ru"
})

export function languageInstruction(locale: Locale) {
  return locale === "en"
    ? "Return all learner-facing prose in English. Keep IDs, enums, code, URLs, and technology names unchanged. Return only the requested JSON."
    : "Возвращай весь текст для ученика на русском языке. Не переводи ID, enum-значения, код, URL и названия технологий. Верни только запрошенный JSON."
}

/** Appends one authoritative instruction so every structured task has the same locale contract. */
export function withLocaleInstruction(input: AiTaskInput, locale: Locale): AiTaskInput {
  return {
    ...input,
    messages: [...input.messages, { role: "system", content: languageInstruction(locale) }],
  }
}

export function hasLearnerContentInLocale(value: unknown, locale: Locale): boolean {
  const text = collectText(value)
  const cyrillic = (text.match(/[А-Яа-яЁё]/g) ?? []).length
  const latin = (text.match(/[A-Za-z]/g) ?? []).length
  return locale === "en"
    ? latin >= 24 && latin * 2 >= cyrillic
    : cyrillic >= 24 && cyrillic * 2 >= latin
}

function collectText(value: unknown, key = ""): string {
  if (typeof value === "string") return isTechnicalField(key) ? "" : value
  if (Array.isArray(value)) return value.map((entry) => collectText(entry, key)).join(" ")
  if (!value || typeof value !== "object") return ""
  return Object.entries(value)
    .map(([entryKey, entryValue]) => collectText(entryValue, entryKey))
    .join(" ")
}

function isTechnicalField(key: string) {
  return [
    "code",
    "language",
    "id",
    "temporaryId",
    "criterionId",
    "sourceTemporaryId",
    "targetTemporaryId",
  ].includes(key)
}
