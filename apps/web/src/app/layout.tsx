import type { Metadata } from "next"
import type { ReactNode } from "react"

import { PRODUCT_NAME } from "@learn2future/core"

import "./globals.css"

import { ThemeProvider } from "@/components/theme-provider"
import { ThemedToaster } from "@/components/themed-toaster"
import { getMessages } from "@/features/presentation/messages"
import { getCurrentLocale } from "@/i18n/server"
import { LocaleProvider } from "@/features/presentation/components/use-document-locale"

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCurrentLocale()
  const messages = getMessages(locale)
  return {
    title: {
      default: PRODUCT_NAME,
      template: locale === "en" ? `%s | ${PRODUCT_NAME}` : `%s — ${PRODUCT_NAME}`,
    },
    description: messages.landing.description,
  }
}

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const locale = await getCurrentLocale()

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <LocaleProvider locale={locale}>
            {children}
            <ThemedToaster />
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
