import type { ReactNode } from "react"

import { AdminNavigation } from "@/features/admin/components/admin-navigation"
import { requireAdmin } from "@/features/admin/server"

export const dynamic = "force-dynamic"

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const actor = await requireAdmin("/admin")
  return (
    <div className="min-h-dvh bg-background md:grid md:grid-cols-[17rem_1fr]">
      <AdminNavigation email={actor.email} />
      <main className="min-w-0 px-5 py-8 sm:px-8 sm:py-10 lg:px-10">{children}</main>
    </div>
  )
}
