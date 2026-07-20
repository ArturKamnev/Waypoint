import type { Metadata } from "next"
import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AuthCard } from "@/features/auth/components/auth-card"
import { FormFeedback } from "@/features/auth/components/form-feedback"
import { getMessages } from "@/features/presentation/messages"
import { getCurrentLocale } from "@/i18n/server"

export async function generateMetadata(): Promise<Metadata> {
  return { title: getMessages(await getCurrentLocale()).auth.confirmationPending }
}

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const [{ status }, locale] = await Promise.all([searchParams, getCurrentLocale()])
  const copy = getMessages(locale).auth
  const pending = status === "pending"
  return (
    <AuthCard
      title={pending ? copy.confirmationPending : copy.confirmationError}
      description={
        pending ? copy.confirmationPendingDescription : copy.confirmationErrorDescription
      }
      footer={
        <Button asChild variant="link" className="h-auto py-0">
          <Link href={pending ? "/auth?mode=login" : "/auth?mode=recovery"}>
            {pending ? copy.goToLogin : copy.requestNewLink}
          </Link>
        </Button>
      }
    >
      <FormFeedback
        status={pending ? "success" : "error"}
        message={pending ? copy.confirmationSent : copy.invalidLink}
      />
    </AuthCard>
  )
}
