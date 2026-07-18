"use server"

import { redirect } from "next/navigation"

import { parseServerEnvironment } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"

import { getAuthErrorMessage, getSafeRedirectPath, type AuthActionResult } from "./result"
import { forgotPasswordSchema, signInSchema, signUpSchema, updatePasswordSchema } from "./schemas"

export async function signUpAction(input: unknown): Promise<AuthActionResult> {
  const parsed = signUpSchema.safeParse(input)
  if (!parsed.success) return { status: "error", message: "Проверьте заполненные поля." }

  const env = parseServerEnvironment(process.env)
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: `${env.APP_URL}/auth/confirm/callback?next=/dashboard`,
    },
  })

  if (error) return { status: "error", message: getAuthErrorMessage(error) }

  if (data.session) {
    return { status: "success", message: "Аккаунт создан.", redirectTo: "/dashboard" }
  }

  return {
    status: "success",
    message: "Письмо с подтверждением отправлено.",
    redirectTo: "/auth/confirm?status=pending",
  }
}

export async function signInAction(input: unknown, next?: string): Promise<AuthActionResult> {
  const parsed = signInSchema.safeParse(input)
  if (!parsed.success) return { status: "error", message: "Проверьте email и пароль." }

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)

  if (error) return { status: "error", message: getAuthErrorMessage(error) }

  return {
    status: "success",
    message: "Вход выполнен.",
    redirectTo: getSafeRedirectPath(next),
  }
}

export async function forgotPasswordAction(input: unknown): Promise<AuthActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input)
  if (!parsed.success) return { status: "error", message: "Введите корректный email." }

  const env = parseServerEnvironment(process.env)
  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${env.APP_URL}/auth/confirm/callback?next=/auth/update-password`,
  })

  if (error) return { status: "error", message: getAuthErrorMessage(error) }

  return {
    status: "success",
    message: "Если аккаунт существует, письмо для восстановления уже отправлено.",
  }
}

export async function updatePasswordAction(input: unknown): Promise<AuthActionResult> {
  const parsed = updatePasswordSchema.safeParse(input)
  if (!parsed.success) return { status: "error", message: "Проверьте новый пароль." }

  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { status: "error", message: "Ссылка истекла. Запросите восстановление ещё раз." }
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return { status: "error", message: getAuthErrorMessage(error) }

  return { status: "success", message: "Пароль обновлён.", redirectTo: "/dashboard" }
}

export async function signOutAction() {
  const supabase = await createServerSupabaseClient()
  await supabase.auth.signOut({ scope: "local" })
  redirect("/auth?mode=login")
}
