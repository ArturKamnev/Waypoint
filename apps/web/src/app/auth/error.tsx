"use client"

import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AuthCard } from "@/features/auth/components/auth-card"

export default function AuthError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <AuthCard
      title="Не удалось открыть вход"
      description="Попробуйте ещё раз. Если проблема повторится, вернитесь к форме входа позже."
      footer={
        <Button asChild variant="link" className="h-auto py-0">
          <Link href="/auth?mode=login">Вернуться ко входу</Link>
        </Button>
      }
    >
      <Button type="button" className="w-full" onClick={reset}>
        Попробовать снова
      </Button>
    </AuthCard>
  )
}
