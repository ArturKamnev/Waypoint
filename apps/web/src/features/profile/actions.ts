"use server"

import { revalidatePath } from "next/cache"
import { cookies } from "next/headers"
import { updateProfile } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"

import { profileSchema } from "./schema"
import { LOCALE_COOKIE } from "@/features/presentation/locale"

export type ProfileActionResult =
  { status: "error"; message: string } | { status: "success"; message: string }

export async function updateProfileAction(input: unknown): Promise<ProfileActionResult> {
  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) return { status: "error", message: "Проверьте данные профиля." }
  const isEnglish = parsed.data.language === "en"

  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user)
    return {
      status: "error",
      message: isEnglish
        ? "Your session has expired. Please sign in again."
        : "Сессия истекла. Войдите снова.",
    }

  const { error } = await updateProfile(supabase, user.id, parsed.data)
  if (error)
    return {
      status: "error",
      message: isEnglish
        ? "We couldn't save your profile. Please try again later."
        : "Не удалось сохранить профиль. Повторите позже.",
    }

  const cookieStore = await cookies()
  cookieStore.set(LOCALE_COOKIE, parsed.data.language, {
    httpOnly: false,
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
  })
  revalidatePath("/dashboard")
  revalidatePath("/settings/profile")
  return { status: "success", message: isEnglish ? "Profile saved." : "Профиль сохранён." }
}
