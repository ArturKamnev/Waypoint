"use client"

import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AuthCard } from "@/features/auth/components/auth-card"
import { useAuthExperience } from "@/features/auth/components/auth-experience-shell"

export default function AuthNotFound() {
  const { copy } = useAuthExperience()
  return (
    <AuthCard
      title={copy.notFoundTitle}
      description={copy.notFoundDescription}
    >
      <Button asChild className="w-full">
        <Link href="/auth?mode=login">{copy.goToLogin}</Link>
      </Button>
    </AuthCard>
  )
}
