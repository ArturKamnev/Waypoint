import "server-only"

import { redirect } from "next/navigation"

import { createServerSupabaseClient } from "@learn2future/database/server"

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

export async function redirectAuthenticatedUser() {
  const user = await getCurrentUser()
  if (user) redirect("/dashboard")
}
