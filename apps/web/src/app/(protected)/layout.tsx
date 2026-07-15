import type { ReactNode } from "react"
import { getCurrentUserProfile, requireUser } from "@/features/auth/server"
import { getAdminRoleForUser } from "@/features/admin/server"
import { AppShell } from "@/features/navigation/components/app-shell"

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard")
  const profile = await getCurrentUserProfile()
  const adminRole = await getAdminRoleForUser(user.id)
  return (
    <AppShell
      displayName={profile?.displayName ?? "Пользователь"}
      email={user.email ?? "Эл. почта недоступна"}
      canOpenAdmin={Boolean(adminRole)}
    >
      {children}
    </AppShell>
  )
}
