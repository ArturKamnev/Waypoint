import type { Metadata } from "next"
import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AuthCard } from "@/features/auth/components/auth-card"
import { AuthShell } from "@/features/auth/components/auth-shell"
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form"
import { redirectAuthenticatedUser } from "@/features/auth/server"

export const metadata: Metadata = { title: "Восстановление пароля" }

export default async function ForgotPasswordPage() {
  await redirectAuthenticatedUser()

  return (
    <AuthShell>
      <AuthCard
        title="Восстановление пароля"
        description="Отправим одноразовую ссылку на email, связанный с аккаунтом."
        footer={
          <Button asChild variant="link" className="h-auto py-0">
            <Link href="/auth/sign-in">Вернуться ко входу</Link>
          </Button>
        }
      >
        <ForgotPasswordForm />
      </AuthCard>
    </AuthShell>
  )
}
