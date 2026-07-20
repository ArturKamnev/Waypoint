"use client"

import { useEffect, useState } from "react"

import { ErrorState } from "@/components/system-states"
import { getMessages } from "@/features/presentation/messages"
import { LocaleProvider } from "@/features/presentation/components/use-document-locale"
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "@/i18n/config"

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)

  useEffect(() => {
    const value = document.cookie
      .split(";")
      .map((entry) => entry.trim())
      .find((entry) => entry.startsWith(`${LOCALE_COOKIE}=`))
      ?.slice(LOCALE_COOKIE.length + 1)
    if (isLocale(value)) setLocale(value)
  }, [])

  const copy = getMessages(locale).common
  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <LocaleProvider locale={locale}>
          <main className="min-h-dvh bg-background px-6 text-foreground">
            <ErrorState
              title={copy.globalErrorTitle}
              description={copy.globalErrorDescription}
              onRetry={reset}
            />
          </main>
        </LocaleProvider>
      </body>
    </html>
  )
}
