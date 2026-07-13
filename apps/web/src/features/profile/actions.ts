"use server"

import { revalidatePath } from "next/cache"
import { updateProfile } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"

import { profileSchema } from "./schema"

export type ProfileActionResult =
  { status: "error"; message: string } | { status: "success"; message: string }

export async function updateProfileAction(input: unknown): Promise<ProfileActionResult> {
  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) return { status: "error", message: "Проверьте данные профиля." }

  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { status: "error", message: "Сессия истекла. Войдите снова." }

  const { error } = await updateProfile(supabase, user.id, parsed.data)
  if (error) return { status: "error", message: "Не удалось сохранить профиль. Повторите позже." }

  revalidatePath("/dashboard")
  revalidatePath("/settings/profile")
  return { status: "success", message: "Профиль сохранён." }
}
