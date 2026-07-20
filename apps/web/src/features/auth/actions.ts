"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { createServerSupabaseClient } from "@learn2future/database/server"

import { LOCALE_COOKIE, resolveLocale } from "@/features/presentation/locale"

import { getAuthErrorMessage, getSafeRedirectPath, type AuthActionResult } from "./result"
import { forgotPasswordSchema, signInSchema, signUpSchema, updatePasswordSchema } from "./schemas"
import { getAuthCallbackUrl } from "./site-url"

async function getActionLocale() {
  const cookieStore = await cookies()
  return resolveLocale({ cookie: cookieStore.get(LOCALE_COOKIE)?.value })
}

export async function signUpAction(input: unknown): Promise<AuthActionResult> {
  const locale = await getActionLocale()
  const parsed = signUpSchema.safeParse(input)
  if (!parsed.success)
    return { status: "error", message: getAuthErrorMessage(null, locale, "invalidSignUp") }

  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: getAuthCallbackUrl("/dashboard"),
    },
  })

  if (error) return { status: "error", message: getAuthErrorMessage(error, locale) }
  if (data.session) {
    return {
      status: "success",
      message: getAuthErrorMessage(null, locale, "accountCreated"),
      redirectTo: "/dashboard",
    }
  }

  return {
    status: "success",
    message: getAuthErrorMessage(null, locale, "confirmationSent"),
    redirectTo: "/auth/confirm?status=pending",
  }
}

export async function signInAction(input: unknown, next?: string): Promise<AuthActionResult> {
  const locale = await getActionLocale()
  const parsed = signInSchema.safeParse(input)
  if (!parsed.success)
    return { status: "error", message: getAuthErrorMessage(null, locale, "invalidSignIn") }

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) return { status: "error", message: getAuthErrorMessage(error, locale) }

  return {
    status: "success",
    message: getAuthErrorMessage(null, locale, "signedIn"),
    redirectTo: getSafeRedirectPath(next),
  }
}

export async function forgotPasswordAction(input: unknown): Promise<AuthActionResult> {
  const locale = await getActionLocale()
  const parsed = forgotPasswordSchema.safeParse(input)
  if (!parsed.success)
    return { status: "error", message: getAuthErrorMessage(null, locale, "invalidEmail") }

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: getAuthCallbackUrl("/auth/update-password"),
  })
  if (error) return { status: "error", message: getAuthErrorMessage(error, locale) }

  return { status: "success", message: getAuthErrorMessage(null, locale, "recoverySent") }
}

export async function updatePasswordAction(input: unknown): Promise<AuthActionResult> {
  const locale = await getActionLocale()
  const parsed = updatePasswordSchema.safeParse(input)
  if (!parsed.success)
    return { status: "error", message: getAuthErrorMessage(null, locale, "invalidPassword") }

  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { status: "error", message: getAuthErrorMessage(null, locale, "expiredLink") }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return { status: "error", message: getAuthErrorMessage(error, locale) }

  return {
    status: "success",
    message: getAuthErrorMessage(null, locale, "passwordUpdated"),
    redirectTo: "/dashboard",
  }
}

export async function signOutAction() {
  const supabase = await createServerSupabaseClient()
  await supabase.auth.signOut({ scope: "local" })
  redirect("/auth?mode=login")
}
