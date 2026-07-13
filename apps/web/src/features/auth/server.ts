import "server-only"

import { redirect } from "next/navigation"

import { getProfile, resolveCurrentUserProfile, type CurrentUserProfile } from "@learn2future/database"
import { createServerSupabaseClient, createServiceSupabaseClient } from "@learn2future/database/server"

export async function getCurrentUser() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  return error ? null : user
}

export async function requireUser(nextPath: string) {
  const user = await getCurrentUser()

  if (!user) {
    redirect(`/auth/sign-in?next=${encodeURIComponent(nextPath)}`)
  }

  return user
}

/** The sole authenticated-profile read used by protected UI. */
export async function getCurrentUserProfile(): Promise<CurrentUserProfile | null> {
  const user = await getCurrentUser()
  if (!user) return null

  const supabase = await createServerSupabaseClient()
  let { data: profile } = await getProfile(supabase, user.id)
  const metadataName =
    typeof user.user_metadata.display_name === "string"
      ? user.user_metadata.display_name
      : typeof user.user_metadata.full_name === "string"
        ? user.user_metadata.full_name
        : null

  // The trigger normally creates this row. This idempotent fallback only heals legacy users
  // whose profile is missing and never replaces an existing learner-selected name.
  if (!profile) {
    await createServiceSupabaseClient()
      .from("profiles")
      .upsert(
        {
          id: user.id,
          display_name: metadataName,
          language: "ru",
          timezone: "UTC",
        },
        { onConflict: "id", ignoreDuplicates: true },
      )
    ;({ data: profile } = await getProfile(supabase, user.id))
  }

  return resolveCurrentUserProfile({
    userId: user.id,
    email: user.email,
    profile,
    authDisplayName: metadataName,
  })
}

export async function redirectAuthenticatedUser() {
  const user = await getCurrentUser()
  if (user) redirect("/dashboard")
}
