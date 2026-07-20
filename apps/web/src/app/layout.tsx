import type { Metadata } from "next"
import type { ReactNode } from "react"
import { cookies } from "next/headers"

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
  const cookieStore = await cookies()
  const locale = resolveLocale(cookieStore.get(LOCALE_COOKIE)?.value)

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
