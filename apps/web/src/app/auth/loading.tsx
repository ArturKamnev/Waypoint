"use client"

import { Skeleton } from "@learn2future/ui/components/ui/skeleton"

import { AuthCard } from "@/features/auth/components/auth-card"
import { useAuthExperience } from "@/features/auth/components/auth-experience-shell"

export default function AuthLoading() {
  const { copy } = useAuthExperience()
  return (
    <AuthCard
      title={copy.loadingTitle}
      description={copy.loadingDescription}
    >
      <div className="space-y-4" aria-live="polite" aria-label={copy.loadingLabel}>
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </AuthCard>
  )
}
