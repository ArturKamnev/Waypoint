"use client"

import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AuthCard } from "@/features/auth/components/auth-card"
import { useAuthExperience } from "@/features/auth/components/auth-experience-shell"

export default function AuthError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const { copy } = useAuthExperience()
  return (
    <AuthCard
      title={copy.authErrorTitle}
      description={copy.authErrorDescription}
      footer={
        <Button asChild variant="link" className="h-auto py-0">
          <Link href="/auth?mode=login">{copy.goToLogin}</Link>
        </Button>
      }
    >
      <Button type="button" className="w-full" onClick={reset}>
        {copy.tryAgain}
      </Button>
    </AuthCard>
  )
}
