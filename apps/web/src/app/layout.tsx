import type { Metadata } from "next"
import type { ReactNode } from "react"
import { cookies, headers } from "next/headers"

import { PRODUCT_NAME } from "@learn2future/core"

import "./globals.css"

import { ThemeProvider } from "@/components/theme-provider"
import { ThemedToaster } from "@/components/themed-toaster"
import { LOCALE_COOKIE, resolveLocale } from "@/features/presentation/locale"

export const metadata: Metadata = {
  title: {
    default: PRODUCT_NAME,
    template: `%s — ${PRODUCT_NAME}`,
  },
  description: "Персональный навигатор в обучении: цель, понятный маршрут и движение вперёд.",
}

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()])
  const locale = resolveLocale({
    cookie: cookieStore.get(LOCALE_COOKIE)?.value,
    acceptLanguage: requestHeaders.get("accept-language"),
  })

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <ThemeProvider>
          {children}
          <ThemedToaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
