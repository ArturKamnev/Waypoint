import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database, Profile } from "./types"

export interface UpdateProfileInput {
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
