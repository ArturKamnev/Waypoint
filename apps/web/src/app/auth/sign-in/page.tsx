import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@learn2future/ui/components/ui/button"
import { AuthCard } from "@/features/auth/components/auth-card"
import { AuthShell } from "@/features/auth/components/auth-shell"
import { SignInForm } from "@/features/auth/components/sign-in-form"
import { getSafeRedirectPath } from "@/features/auth/result"
import { redirectAuthenticatedUser } from "@/features/auth/server"
export const metadata: Metadata = { title: "Войти" }
export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  await redirectAuthenticatedUser()
  const { next } = await searchParams
  return (
    <AuthShell>
      <AuthCard
        title="Войти"
        description="Продолжите обучение с того места, где остановились."
        footer={
          <div className="flex flex-wrap items-center justify-center gap-1 text-sm">
            <span className="text-muted-foreground">Нет аккаунта?</span>
            <Button asChild variant="link" className="h-auto px-1 py-0">
              <Link href="/auth/sign-up">Создать аккаунт</Link>
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <SignInForm nextPath={getSafeRedirectPath(next)} />
          <Button asChild variant="link" className="w-full">
            <Link href="/auth/forgot-password">Восстановить доступ</Link>
          </Button>
        </div>
      </AuthCard>
    </AuthShell>
  )
}
