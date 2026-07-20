"use server"

import { revalidatePath } from "next/cache"
import { updateProfile } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"

import { profileSchema } from "./schema"
import type { ProfileActionResult } from "./profile-action.types"
import { setCurrentLocale } from "@/i18n/actions"

export async function updateProfileAction(input: unknown): Promise<ProfileActionResult> {
  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) return { status: "error", code: "PROFILE_VALIDATION" }

  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { status: "error", code: "PROFILE_SESSION" }

  const { error } = await updateProfile(supabase, user.id, parsed.data)
  if (error) return { status: "error", code: "PROFILE_SAVE_FAILED" }

  await setCurrentLocale(parsed.data.language)
  revalidatePath("/dashboard")
  revalidatePath("/settings/profile")
  return { status: "success", code: "PROFILE_SAVED" }
}
