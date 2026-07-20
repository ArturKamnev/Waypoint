import type { Metadata } from "next"

import { AuthModeContent } from "@/features/auth/components/auth-mode-content"
import { getSafeRedirectPath } from "@/features/auth/result"
import { redirectAuthenticatedUser } from "@/features/auth/server"
import { getCurrentLocale } from "@/i18n/server"
import { getMessages } from "@/features/presentation/messages"

export async function generateMetadata(): Promise<Metadata> {
  return { title: getMessages(await getCurrentLocale()).auth.signIn }
}

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  await redirectAuthenticatedUser()
  const { next } = await searchParams

  return <AuthModeContent nextPath={getSafeRedirectPath(next)} />
}
