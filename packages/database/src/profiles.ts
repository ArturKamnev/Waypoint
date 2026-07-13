import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database, Profile } from "./types"

export interface UpdateProfileInput {
  displayName: string
  language: "ru" | "en"
  timezone: string
}

export interface CurrentUserProfile {
  userId: string
  email: string | null
  displayName: string
  language: "ru" | "en"
  timezone: string
}

const profileColumns =
  "id, display_name, language, timezone, onboarding_status, created_at, updated_at" as const

export async function getProfile(client: SupabaseClient<Database>, userId: string) {
  return client.from("profiles").select(profileColumns).eq("id", userId).single<Profile>()
}

export async function updateProfile(
  client: SupabaseClient<Database>,
  userId: string,
  input: UpdateProfileInput,
) {
  return client
    .from("profiles")
    .update({
      display_name: input.displayName,
      language: input.language,
      timezone: input.timezone,
    })
    .eq("id", userId)
    .select(profileColumns)
    .single<Profile>()
}

/**
 * Resolves the one display name used by every authenticated surface.
 * Authentication metadata is only a fallback: a saved profile always wins.
 */
export function resolveCurrentUserProfile(input: {
  userId: string
  email: string | null | undefined
  profile: Profile | null | undefined
  authDisplayName: string | null | undefined
}): CurrentUserProfile {
  const displayName =
    normalizeDisplayName(input.profile?.display_name) ??
    normalizeDisplayName(input.authDisplayName) ??
    emailLocalPart(input.email) ??
    "Пользователь"

  return {
    userId: input.userId,
    email: input.email ?? null,
    displayName,
    language: input.profile?.language === "en" ? "en" : "ru",
    timezone: input.profile?.timezone || "UTC",
  }
}

function normalizeDisplayName(value: string | null | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function emailLocalPart(email: string | null | undefined) {
  const localPart = email?.split("@")[0]?.trim()
  return localPart ? localPart : null
}
