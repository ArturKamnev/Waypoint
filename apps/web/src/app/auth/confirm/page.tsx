import type { Metadata } from "next"
import { cookies } from "next/headers"
import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AuthCard } from "@/features/auth/components/auth-card"
import { FormFeedback } from "@/features/auth/components/form-feedback"
import { LOCALE_COOKIE, resolveLocale } from "@/features/presentation/locale"
import { getMessages } from "@/features/presentation/messages"

export const metadata: Metadata = { title: "Email confirmation" }

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const [{ status }, cookieStore] = await Promise.all([searchParams, cookies()])
  const copy = getMessages(resolveLocale({ cookie: cookieStore.get(LOCALE_COOKIE)?.value })).auth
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
