import type { ReactNode } from "react"

import { AdminNavigation } from "@/features/admin/components/admin-navigation"
import { requireAdmin } from "@/features/admin/server"

export const dynamic = "force-dynamic"

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const actor = await requireAdmin("/admin")
  return (
    <div className="min-h-dvh bg-muted/30 md:flex">
      <AdminNavigation email={actor.email} />
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  )
}
