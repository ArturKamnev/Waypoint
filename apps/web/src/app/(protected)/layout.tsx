import type { ReactNode } from "react"

import { getProfile } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"

import { requireUser } from "@/features/auth/server"
import { AppShell } from "@/features/navigation/components/app-shell"

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard")
  const supabase = await createServerSupabaseClient()
  const { data: profile } = await getProfile(supabase, user.id)
  const displayName = profile?.display_name ?? user.email?.split("@")[0] ?? "Пользователь"

  return (
    <AppShell displayName={displayName} email={user.email ?? "Email недоступен"}>
      {children}
    </AppShell>
  )
}
