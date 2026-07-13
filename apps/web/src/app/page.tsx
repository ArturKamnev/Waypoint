import Link from "next/link"

import { PRODUCT_NAME } from "@learn2future/core"
import { DotPattern } from "@learn2future/ui/components/magicui/dot-pattern"
import { Badge } from "@learn2future/ui/components/ui/badge"
import { Button } from "@learn2future/ui/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"

export default function HomePage() {
  return (
    <main className="relative isolate flex min-h-dvh overflow-hidden px-4 py-6 sm:px-6 sm:py-10">
      <DotPattern className="-z-10 text-primary/10" />

      <div className="mx-auto flex w-full max-w-5xl flex-col">
        <header className="flex items-center gap-3" aria-label={PRODUCT_NAME}>
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-sm">
            L2F
          </span>
          <span className="font-semibold">{PRODUCT_NAME}</span>
        </header>

        <section className="flex flex-1 items-center justify-center py-12 sm:py-16">
          <Card className="w-full max-w-2xl shadow-sm">
            <CardHeader className="gap-5 p-6 sm:p-10">
              <Badge id="mvp-status" variant="secondary" className="w-fit">
                Разработка MVP
              </Badge>
              <div className="space-y-4">
                <CardTitle className="max-w-xl">
                  <h1 className="text-balance text-3xl leading-tight sm:text-5xl sm:leading-tight">
                    Учитесь последовательно — с наставником, который проверяет практику
                  </h1>
                </CardTitle>
                <CardDescription className="max-w-xl text-pretty text-base leading-7 sm:text-lg">
                  Learn2Future поможет сформулировать цель, построить персональный маршрут и
                  открывать новые темы только после уверенного прохождения предыдущих.
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="px-6 pb-0 sm:px-10">
              <p className="text-pretty text-sm text-muted-foreground">
                Первое направление — Python и Python Backend для начинающих.
              </p>
            </CardContent>

            <CardFooter className="flex-col items-stretch gap-3 p-6 sm:flex-row sm:items-center sm:p-10">
              <Button asChild className="sm:w-auto">
                <Link href="/auth/sign-in">Войти в приложение</Link>
              </Button>
              <span className="text-sm text-muted-foreground">
                Доступ ограничен участниками закрытого alpha-тестирования.
              </span>
            </CardFooter>
          </Card>
        </section>

        <footer className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} {PRODUCT_NAME}
        </footer>
      </div>
    </main>
  )
}
