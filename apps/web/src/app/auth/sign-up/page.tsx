import type { Metadata } from "next"
import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AuthCard } from "@/features/auth/components/auth-card"
import { AuthShell } from "@/features/auth/components/auth-shell"
import { SignUpForm } from "@/features/auth/components/sign-up-form"
import { redirectAuthenticatedUser } from "@/features/auth/server"

export const metadata: Metadata = { title: "Регистрация" }

export default async function SignUpPage() {
  await redirectAuthenticatedUser()

  return (
    <AuthShell>
      <AuthCard
        title="Создание аккаунта"
        description="Укажите данные для безопасного доступа к будущему учебному маршруту."
        footer={
          <div className="flex flex-wrap items-center justify-center gap-1 text-sm">
            <span className="text-muted-foreground">Уже есть аккаунт?</span>
            <Button asChild variant="link" className="h-auto px-1 py-0">
              <Link href="/auth/sign-in">Войти</Link>
            </Button>
          </div>
        }
      >
        <SignUpForm />
      </AuthCard>
    </AuthShell>
  )
}
