import type { Metadata } from "next"
import { cookies } from "next/headers"
import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AuthCard } from "@/features/auth/components/auth-card"
import { FormFeedback } from "@/features/auth/components/form-feedback"
import { UpdatePasswordForm } from "@/features/auth/components/update-password-form"
import { getCurrentUser } from "@/features/auth/server"
import { LOCALE_COOKIE, resolveLocale } from "@/features/presentation/locale"
import { getMessages } from "@/features/presentation/messages"

export const metadata: Metadata = { title: "New password" }

export default async function UpdatePasswordPage() {
  const [user, cookieStore] = await Promise.all([getCurrentUser(), cookies()])
  const copy = getMessages(resolveLocale({ cookie: cookieStore.get(LOCALE_COOKIE)?.value })).auth
  return (
    <AuthCard
      title={copy.newPassword}
      description={copy.newPasswordDescription}
      footer={
        <Button asChild variant="link" className="h-auto py-0">
          <Link href={user ? "/dashboard" : "/auth?mode=recovery"}>
            {user ? copy.goToLearning : copy.requestNewLink}
          </Link>
        </Button>
      }
    >
      {user ? <UpdatePasswordForm /> : <FormFeedback status="error" message={copy.invalidLink} />}
    </AuthCard>
  )
}
