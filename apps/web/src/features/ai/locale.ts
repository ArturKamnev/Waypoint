import "server-only"

import { cache } from "react"

import { getProfile } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"
import type { AiTaskInput } from "@learn2future/ai/server"

import { getCurrentLocale } from "@/i18n/server"
import { isLocale, type Locale } from "@/i18n/config"

const getProfileLocale = cache(async (userId: string): Promise<Locale | undefined> => {
  const supabase = await createServerSupabaseClient()
  const { data: profile } = await getProfile(supabase, userId)
  return profile?.language === "en" ? "en" : profile?.language === "ru" ? "ru" : undefined
})

/** Resolves AI locale through the same cookie > profile > browser > default order as the UI. */
export async function getCurrentAiLocale(userId: string): Promise<Locale> {
  return getCurrentLocale({ profileLanguage: await getProfileLocale(userId) })
}

/** Returns a persisted entity locale when it is valid, without rewriting old content. */
export function getPersistedContentLocale(value: string | null | undefined): Locale | undefined {
  return isLocale(value) ? value : undefined
}

/** The sole language contract appended to every AI task. */
export function getAiLanguageInstruction(locale: Locale) {
  return locale === "en"
    ? "Respond only in English. All learner-facing text fields must be in English. Do not add Russian headings or explanations. Do not translate code, identifiers, library names, URLs, or user-provided text. Return only the requested JSON."
    : "Отвечай только на русском языке. Все пользовательские текстовые поля должны быть на русском. Не добавляй английские пояснения и заголовки. Не переводи код, идентификаторы, названия библиотек, URL и текст пользователя. Верни только запрошенный JSON."
}

/** Appends one authoritative instruction so every structured task has the same locale contract. */
export function withLocaleInstruction(input: AiTaskInput, locale: Locale): AiTaskInput {
  return {
    ...input,
    messages: [...input.messages, { role: "system", content: getAiLanguageInstruction(locale) }],
  }
}

export function hasLearnerContentInLocale(value: unknown, locale: Locale): boolean {
  const text = collectText(value)
  const cyrillic = (text.match(/\p{Script=Cyrillic}/gu) ?? []).length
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
