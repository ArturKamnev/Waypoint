import type { Metadata } from "next"
import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AuthCard } from "@/features/auth/components/auth-card"
import { AuthShell } from "@/features/auth/components/auth-shell"
import { FormFeedback } from "@/features/auth/components/form-feedback"

export const metadata: Metadata = { title: "Подтверждение email" }

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { status } = await searchParams
  const isPending = status === "pending"

  return (
    <AuthShell>
      <AuthCard
        title={isPending ? "Подтвердите email" : "Ссылка не сработала"}
        description={
          isPending
            ? "Откройте письмо от Learn2Future и перейдите по ссылке подтверждения."
            : "Ссылки подтверждения и восстановления одноразовые и действуют ограниченное время."
        }
        footer={
          <Button asChild variant="link" className="h-auto py-0">
            <Link href={isPending ? "/auth/sign-in" : "/auth/forgot-password"}>
              {isPending ? "Перейти ко входу" : "Запросить новую ссылку"}
            </Link>
          </Button>
        }
      >
        <FormFeedback
          status={isPending ? "success" : "error"}
          message={
            isPending
              ? "Письмо отправлено. Если его нет во входящих, проверьте папку «Спам»."
              : "Ссылка недействительна, уже использована или истекла."
          }
        />
      </AuthCard>
    </AuthShell>
  )
}
