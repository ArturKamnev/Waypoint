import type { ReactNode } from "react"
import { cookies, headers } from "next/headers"

import { AuthCosmicLayout } from "@/features/auth/components/auth-cosmic-layout"
import { LOCALE_COOKIE, resolveLocale } from "@/features/presentation/locale"

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()])
  const locale = resolveLocale({
    cookie: cookieStore.get(LOCALE_COOKIE)?.value,
    acceptLanguage: requestHeaders.get("accept-language"),
  })

  return <AuthCosmicLayout locale={locale}>{children}</AuthCosmicLayout>
}
