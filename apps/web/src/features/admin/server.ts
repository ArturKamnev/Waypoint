import "server-only"

import {
  createServerSupabaseClient,
  createServiceSupabaseClient,
} from "@learn2future/database/server"
import { redirect } from "next/navigation"

import { adminRoleSchema } from "./schemas"

export type AdminRole = "admin" | "superadmin"
export type AdminActor = { userId: string; email: string; role: AdminRole }

export async function requireAdmin(nextPath = "/admin"): Promise<AdminActor> {
  const sessionClient = await createServerSupabaseClient()
  const {
    data: { user },
    error,
  } = await sessionClient.auth.getUser()
  if (error || !user?.email) redirect(`/auth/sign-in?next=${encodeURIComponent(nextPath)}`)

  const { data: roleRow, error: roleError } = await createServiceSupabaseClient()
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle()
  if (
    roleError ||
    !roleRow ||
    !adminRoleSchema.safeParse(roleRow.role).success ||
    roleRow.role === "user"
  )
    redirect("/dashboard?admin=forbidden")

  return { userId: user.id, email: user.email, role: roleRow.role as AdminRole }
}

export async function requireSuperAdmin(nextPath = "/admin"): Promise<AdminActor> {
  const actor = await requireAdmin(nextPath)
  if (actor.role !== "superadmin") redirect("/admin?error=superadmin_required")
  return actor
}

export function newAdminRequestId() {
  return `adm_${crypto.randomUUID()}`
}
