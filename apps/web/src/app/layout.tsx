import type { Metadata } from "next"
import type { ReactNode } from "react"

import { PRODUCT_NAME } from "@learn2future/core"

import "./globals.css"

import { ThemeProvider } from "@/components/theme-provider"
import { ThemedToaster } from "@/components/themed-toaster"
import { getCurrentLocale } from "@/i18n/server"
import { getMessages } from "@/features/presentation/messages"
import { LocaleProvider } from "@/features/presentation/components/use-document-locale"

export async function generateMetadata(): Promise<Metadata> {
  const copy = getMessages(await getCurrentLocale()).landing
  return {
    title: {
      default: PRODUCT_NAME,
      template: `%s — ${PRODUCT_NAME}`,
    },
    description: copy.description,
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
