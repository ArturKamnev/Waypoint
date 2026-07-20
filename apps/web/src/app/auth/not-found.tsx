import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AuthCard } from "@/features/auth/components/auth-card"

export default function AuthNotFound() {
  return (
    <AuthCard
      title="Страница не найдена"
      description="Эта ссылка могла устареть или быть неполной."
    >
      <Button asChild className="w-full">
        <Link href="/auth?mode=login">Перейти ко входу</Link>
      </Button>
    </AuthCard>
  )
}
