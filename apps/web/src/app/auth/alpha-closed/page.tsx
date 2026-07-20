"use client"

import { AuthCard } from "@/features/auth/components/auth-card"
import { useAuthExperience } from "@/features/auth/components/auth-experience-shell"

export default function AlphaClosedPage() {
  const { copy } = useAuthExperience()
  return (
    <AuthCard title={copy.closedTitle} description={copy.closedDescription}>
      <p className="text-sm leading-6 text-muted-foreground">{copy.closedHelp}</p>
    </AuthCard>
  )
}
