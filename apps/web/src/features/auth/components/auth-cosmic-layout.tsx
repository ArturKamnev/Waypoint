import type { ReactNode } from "react"

import { AuthExperienceShell } from "./auth-experience-shell"

export function AuthCosmicLayout({ children }: { children: ReactNode }) {
  return <AuthExperienceShell>{children}</AuthExperienceShell>
}
