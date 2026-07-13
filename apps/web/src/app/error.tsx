"use client"

import { Button } from "@learn2future/ui/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@learn2future/ui/components/ui/card"

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-balance text-2xl">Не удалось загрузить страницу</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-pretty text-muted-foreground">
            Повторите попытку. Если проблема сохранится, сообщите команде разработки.
          </p>
          <Button type="button" onClick={reset}>
            Попробовать снова
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}
