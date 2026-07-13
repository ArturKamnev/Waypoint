import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@learn2future/ui/components/ui/card"

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-balance text-2xl">Страница не найдена</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-pretty text-muted-foreground">
            Возможно, адрес изменился или этот раздел ещё не создан.
          </p>
          <Button asChild>
            <Link href="/">Вернуться на главную</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}
