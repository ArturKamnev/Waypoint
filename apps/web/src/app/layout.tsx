import type { Metadata } from "next"
import type { ReactNode } from "react"

import { PRODUCT_NAME } from "@learn2future/core"

import "./globals.css"

import { ThemeProvider } from "@/components/theme-provider"
import { ThemedToaster } from "@/components/themed-toaster"

export const metadata: Metadata = {
  title: {
    default: PRODUCT_NAME,
    template: `%s — ${PRODUCT_NAME}`,
  },
  description: "Персональный навигатор в обучении: цель, понятный маршрут и движение вперёд.",
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          {children}
          <ThemedToaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
