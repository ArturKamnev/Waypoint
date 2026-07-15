"use client"

import { ErrorState } from "@/components/system-states"

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="ru">
      <body>
        <main className="min-h-dvh bg-background px-6 text-foreground">
          <ErrorState
            title="Что-то пошло не так"
            description="Перезагрузите страницу и попробуйте ещё раз."
            onRetry={reset}
          />
        </main>
      </body>
    </html>
  )
}
