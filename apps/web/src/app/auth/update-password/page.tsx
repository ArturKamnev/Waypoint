import type { Metadata } from "next"
import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AuthCard } from "@/features/auth/components/auth-card"
import { FormFeedback } from "@/features/auth/components/form-feedback"
import { UpdatePasswordForm } from "@/features/auth/components/update-password-form"
import { getCurrentUser } from "@/features/auth/server"
import { getMessages } from "@/features/presentation/messages"
import { getCurrentLocale } from "@/i18n/server"

export async function generateMetadata(): Promise<Metadata> {
  return { title: getMessages(await getCurrentLocale()).auth.newPassword }
}

export default async function UpdatePasswordPage() {
  const [user, locale] = await Promise.all([getCurrentUser(), getCurrentLocale()])
  const copy = getMessages(locale).auth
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
