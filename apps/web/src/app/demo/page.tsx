import type { Metadata } from "next"
import { cookies } from "next/headers"
import { ArrowLeft, Check, Circle, Compass, LockKeyhole, Play, Sparkles } from "lucide-react"
import Link from "next/link"

import { Badge } from "@learn2future/ui/components/ui/badge"
import { Button } from "@learn2future/ui/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"
import { Progress } from "@learn2future/ui/components/ui/progress"

import { LocaleSwitcher } from "@/features/presentation/components/locale-switcher"
import { resolveLocale, type Locale } from "@/features/presentation/locale"
import { ThemeSwitcher } from "@/features/navigation/components/theme-switcher"
import { WaypointLogo } from "@/features/navigation/components/waypoint-logo"

export const metadata: Metadata = {
  title: "Demo",
  description: "A static, account-free preview of the Waypoint learning experience.",
}

const copy: Record<Locale, {
  back: string
  label: string
  title: string
  description: string
  staticNotice: string
  route: string
  today: string
  practice: string
  routeTitle: string
  routeDescription: string
  progress: string
  stageComplete: string
  stageCurrent: string
  stageLocked: string
  lessonLabel: string
  lessonTitle: string
  lessonDescription: string
  lessonAction: string
  practiceTitle: string
  practiceDescription: string
  practiceStatus: string
  howItWorks: string
  steps: readonly string[]
  accountCta: string
}> = {
  ru: {
    back: "На главную",
    label: "Интерактивный пример",
    title: "Посмотрите, как Waypoint ведёт к следующему шагу.",
    description:
      "Это безопасный пример учебного маршрута: без аккаунта, сохранения данных и обращений к AI.",
    staticNotice: "Демо показывает заранее подготовленный сценарий.",
    route: "Маршрут",
    today: "Сегодня",
    practice: "Практика",
    routeTitle: "Python backend: основы",
    routeDescription: "Короткий путь от основ HTTP к первому API.",
    progress: "2 из 5 этапов пройдено",
    stageComplete: "Основы HTTP",
    stageCurrent: "Читаем ответ API",
    stageLocked: "Создаём первый endpoint",
    lessonLabel: "Следующий шаг",
    lessonTitle: "Читаем ответ API",
    lessonDescription:
      "Разберите статус-код, заголовки и JSON-данные в одном ответе сервера.",
    lessonAction: "Открыть пример урока",
    practiceTitle: "Небольшая практика",
    practiceDescription:
      "Назовите статус-код, который обычно подтверждает успешный запрос.",
    practiceStatus: "Ответ уже проверен в демо",
    howItWorks: "Как устроено обучение",
    steps: ["Подтверждаем цель", "Делаем один понятный шаг", "Закрепляем практикой"],
    accountCta: "Войти в Waypoint",
  },
  en: {
    back: "Back to home",
    label: "Interactive preview",
    title: "See how Waypoint guides the next learning step.",
    description:
      "This is a safe sample learning route: no account, stored data, or AI requests are involved.",
    staticNotice: "This demo shows a prepared scenario.",
    route: "Route",
    today: "Today",
    practice: "Practice",
    routeTitle: "Python backend: foundations",
    routeDescription: "A short path from HTTP basics to your first API.",
    progress: "2 of 5 stages complete",
    stageComplete: "HTTP foundations",
    stageCurrent: "Read an API response",
    stageLocked: "Build your first endpoint",
    lessonLabel: "Next step",
    lessonTitle: "Read an API response",
    lessonDescription: "Inspect the status code, headers, and JSON data in one server response.",
    lessonAction: "Open lesson example",
    practiceTitle: "A small practice task",
    practiceDescription: "Name the status code that usually confirms a successful request.",
    practiceStatus: "Answer checked in this preview",
    howItWorks: "How learning works",
    steps: ["Confirm your goal", "Take one clear step", "Reinforce it with practice"],
    accountCta: "Sign in to Waypoint",
  },
}

export default async function DemoPage() {
  const cookieStore = await cookies()
  const locale = resolveLocale(cookieStore.get("waypoint-locale")?.value)
  const t = copy[locale]

  return (
    <main className="min-h-dvh bg-background px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="flex items-center justify-between gap-3" aria-label="Waypoint">
          <Link
            href="/"
            className="flex min-h-10 items-center gap-3 rounded-md text-sm font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <WaypointLogo size="sidebar" markOnly priority />
            <span>Waypoint</span>
          </Link>
          <div className="flex items-center gap-1">
            <LocaleSwitcher locale={locale} />
            <ThemeSwitcher />
          </div>
        </header>

        <section className="grid items-end gap-5 border-b pb-6 sm:grid-cols-[minmax(0,1fr)_auto]" aria-labelledby="demo-title">
          <div className="space-y-3">
            <Badge variant="secondary" className="w-fit gap-1.5">
              <Sparkles className="size-3" aria-hidden="true" />
              {t.label}
            </Badge>
            <h1 id="demo-title" className="max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
              {t.title}
            </h1>
            <p className="max-w-2xl text-pretty leading-7 text-muted-foreground">{t.description}</p>
          </div>
          <Button variant="ghost" asChild className="w-fit">
            <Link href="/">
              <ArrowLeft aria-hidden="true" />
              {t.back}
            </Link>
          </Button>
        </section>

        <section className="grid gap-4 lg:grid-cols-[13rem_minmax(0,1fr)_minmax(15rem,0.72fr)]" aria-label={t.label}>
          <nav className="rounded-xl border bg-card p-2 text-sm lg:min-h-[26rem]" aria-label={t.route}>
            <p className="px-3 pb-2 pt-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Waypoint
            </p>
            <DemoNavItem icon={Compass} label={t.route} active />
            <DemoNavItem icon={Play} label={t.today} />
            <DemoNavItem icon={Check} label={t.practice} />
          </nav>

          <Card className="border">
            <CardHeader className="gap-3 border-b p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge variant="outline" className="w-fit font-medium">
                  {t.route}
                </Badge>
                <span className="text-sm text-muted-foreground">{t.progress}</span>
              </div>
              <div className="space-y-1">
                <CardTitle className="text-xl">{t.routeTitle}</CardTitle>
                <CardDescription className="leading-6">{t.routeDescription}</CardDescription>
              </div>
              <Progress value={40} aria-label={t.progress} />
            </CardHeader>
            <CardContent className="space-y-1 p-5 sm:p-6">
              <Stage icon={Check} label={t.stageComplete} detail="01" complete />
              <Stage icon={Circle} label={t.stageCurrent} detail="02" current />
              <Stage icon={LockKeyhole} label={t.stageLocked} detail="03" />
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card className="border">
              <CardHeader className="p-5 pb-3">
                <CardDescription>{t.lessonLabel}</CardDescription>
                <CardTitle className="text-lg">{t.lessonTitle}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5 pt-0">
                <p className="text-sm leading-6 text-muted-foreground">{t.lessonDescription}</p>
                <Button type="button" className="w-full" disabled>
                  <Play aria-hidden="true" />
                  {t.lessonAction}
                </Button>
              </CardContent>
            </Card>

            <Card className="border bg-muted/35">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-base">{t.practiceTitle}</CardTitle>
                <CardDescription className="leading-6">{t.practiceDescription}</CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0">
                <p className="flex items-center gap-2 text-sm font-medium text-success">
                  <Check className="size-4" aria-hidden="true" />
                  {t.practiceStatus}
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="rounded-xl border bg-card p-5 sm:p-6" aria-labelledby="how-it-works">
          <h2 id="how-it-works" className="text-base font-semibold">
            {t.howItWorks}
          </h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {t.steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-sm leading-6 text-muted-foreground">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </section>

        <footer className="flex flex-col items-start justify-between gap-3 border-t pt-5 text-sm text-muted-foreground sm:flex-row sm:items-center">
          <p>{t.staticNotice}</p>
          <Button variant="outline" asChild>
            <Link href="/auth?mode=login">{t.accountCta}</Link>
          </Button>
        </footer>
      </div>
    </main>
  )
}

function DemoNavItem({
  icon: Icon,
  label,
  active = false,
}: {
  icon: typeof Compass
  label: string
  active?: boolean
}) {
  return (
    <span
      className={`flex min-h-10 items-center gap-3 rounded-md px-3 ${active ? "bg-sidebar-accent font-medium text-foreground" : "text-muted-foreground"}`}
    >
      <Icon className="size-[18px]" aria-hidden="true" />
      {label}
    </span>
  )
}

function Stage({
  icon: Icon,
  label,
  detail,
  complete = false,
  current = false,
}: {
  icon: typeof Check
  label: string
  detail: string
  complete?: boolean
  current?: boolean
}) {
  return (
    <div
      className={`flex min-h-14 items-center gap-3 rounded-lg px-3 ${current ? "bg-accent text-accent-foreground" : ""}`}
    >
      <span
        className={`flex size-8 shrink-0 items-center justify-center rounded-full border ${complete ? "border-success bg-success text-primary-foreground" : current ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
      >
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 text-sm font-medium">{label}</span>
      <span className="text-xs tabular-nums text-muted-foreground">{detail}</span>
    </div>
  )
}
