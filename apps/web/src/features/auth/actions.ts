"use server"

import { createServerSupabaseClient } from "@learn2future/database/server"

import { getAuthErrorCode, getSafeRedirectPath, type AuthActionResult } from "./result"
import { forgotPasswordSchema, signInSchema, signUpSchema, updatePasswordSchema } from "./schemas"
import { getAuthCallbackUrl } from "./site-url"

export async function signUpAction(input: unknown): Promise<AuthActionResult> {
  const parsed = signUpSchema.safeParse(input)
  if (!parsed.success)
    return { status: "error", code: "AUTH_SIGN_UP_INVALID" }

  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: getAuthCallbackUrl("/dashboard"),
    },
  })

  if (error) return { status: "error", code: getAuthErrorCode(error) }
  if (data.session) {
    return {
      status: "success",
      code: "AUTH_ACCOUNT_CREATED",
      redirectTo: "/dashboard",
    }
  }

  return {
    status: "success",
    code: "AUTH_CONFIRMATION_SENT",
    redirectTo: "/auth/confirm?status=pending",
  }
}

export async function signInAction(input: unknown, next?: string): Promise<AuthActionResult> {
  const parsed = signInSchema.safeParse(input)
  if (!parsed.success)
    return { status: "error", code: "AUTH_SIGN_IN_INVALID" }

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) return { status: "error", code: getAuthErrorCode(error) }

  return {
    status: "success",
    code: "AUTH_SIGNED_IN",
    redirectTo: getSafeRedirectPath(next),
  }
}

export async function forgotPasswordAction(input: unknown): Promise<AuthActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input)
  if (!parsed.success)
    return { status: "error", code: "AUTH_EMAIL_INVALID" }

  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: getAuthCallbackUrl("/auth/update-password"),
  })
  if (error) return { status: "error", code: getAuthErrorCode(error) }

  return { status: "success", code: "AUTH_RECOVERY_SENT" }
}

export async function updatePasswordAction(input: unknown): Promise<AuthActionResult> {
  const parsed = updatePasswordSchema.safeParse(input)
  if (!parsed.success)
    return { status: "error", code: "AUTH_PASSWORD_INVALID" }

  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { status: "error", code: "AUTH_LINK_EXPIRED" }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) return { status: "error", code: getAuthErrorCode(error) }

  return {
    status: "success",
    code: "AUTH_PASSWORD_UPDATED",
    redirectTo: "/dashboard",
  }
}

export async function signOutAction(): Promise<AuthActionResult> {
  const supabase = await createServerSupabaseClient()
  const { error } = await supabase.auth.signOut({ scope: "local" })
  if (error) return { status: "error", code: getAuthErrorCode(error) }

  return { status: "success", code: "AUTH_SIGNED_OUT", redirectTo: "/auth?mode=login" }
}
