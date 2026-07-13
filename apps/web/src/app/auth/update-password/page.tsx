import type { Metadata } from "next"
import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AuthCard } from "@/features/auth/components/auth-card"
import { AuthShell } from "@/features/auth/components/auth-shell"
import { FormFeedback } from "@/features/auth/components/form-feedback"
import { UpdatePasswordForm } from "@/features/auth/components/update-password-form"
import { getCurrentUser } from "@/features/auth/server"

export const metadata: Metadata = { title: "Новый пароль" }

export default async function UpdatePasswordPage() {
  const user = await getCurrentUser()

  return (
    <AuthShell>
      <AuthCard
        title="Новый пароль"
        description="Установите новый пароль для аккаунта. Ссылка восстановления действует ограниченное время."
        footer={
          <Button asChild variant="link" className="h-auto py-0">
            <Link href={user ? "/dashboard" : "/auth/forgot-password"}>
              {user ? "Вернуться в приложение" : "Запросить новую ссылку"}
            </Link>
          </Button>
        }
      >
        {user ? (
          <UpdatePasswordForm />
        ) : (
          <FormFeedback status="error" message="Ссылка недействительна или уже истекла." />
        )}
      </AuthCard>
    </AuthShell>
  )
}
