import type { Metadata } from "next"
import type { ReactNode } from "react"

import { PRODUCT_NAME } from "@learn2future/core"
import { Toaster } from "@learn2future/ui/components/ui/sonner"

import "./globals.css"

export const metadata: Metadata = {
  title: {
    default: PRODUCT_NAME,
    template: `%s — ${PRODUCT_NAME}`,
  },
  description: "AI-наставник с последовательным обучением и проверкой практики.",
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ru">
      <body>
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  )
}
