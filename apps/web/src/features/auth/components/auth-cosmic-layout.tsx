import type { ReactNode } from "react"

import type { Locale } from "@/features/presentation/locale"

import { AuthExperienceShell } from "./auth-experience-shell"

export function AuthCosmicLayout({ children, locale }: { children: ReactNode; locale: Locale }) {
  return <AuthExperienceShell locale={locale}>{children}</AuthExperienceShell>
}
