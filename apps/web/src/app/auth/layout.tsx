import type { ReactNode } from "react"

import { AuthCosmicLayout } from "@/features/auth/components/auth-cosmic-layout"
import { getCurrentLocale } from "@/i18n/server"

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const locale = await getCurrentLocale()

  return <AuthCosmicLayout locale={locale}>{children}</AuthCosmicLayout>
}
