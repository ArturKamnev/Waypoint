"use client"

import { Button } from "@learn2future/ui/components/ui/button"

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="ru">
      <body>
        <main className="flex min-h-dvh items-center justify-center p-6">
          <div className="max-w-md space-y-4 text-center">
            <h1 className="text-balance text-2xl font-semibold">Произошла критическая ошибка</h1>
            <p className="text-pretty">Перезагрузите интерфейс и повторите попытку.</p>
            <Button type="button" onClick={reset}>
              Перезагрузить
            </Button>
          </div>
        </main>
      </body>
    </html>
  )
}
