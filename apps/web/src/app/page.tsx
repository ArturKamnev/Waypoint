import { cookies, headers } from "next/headers"
import Link from "next/link"

import { Badge } from "@learn2future/ui/components/ui/badge"
import { Button } from "@learn2future/ui/components/ui/button"

import { ThemeSwitcher } from "@/features/navigation/components/theme-switcher"
import { WaypointLogo } from "@/features/navigation/components/waypoint-logo"
import { LocalePreference } from "@/features/presentation/components/locale-preference"
import { LocaleSwitcher } from "@/features/presentation/components/locale-switcher"
import { LOCALE_COOKIE, resolveLocale } from "@/features/presentation/locale"
import { getMessages } from "@/features/presentation/messages"

export default async function HomePage() {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()])
  const locale = resolveLocale({
    cookie: cookieStore.get(LOCALE_COOKIE)?.value,
    acceptLanguage: requestHeaders.get("accept-language"),
  })
  const copy = getMessages(locale).landing

  return (
    <main className="flex min-h-dvh bg-background px-5 py-5 sm:px-8 sm:py-8">
      <LocalePreference locale={locale} />
      <div className="mx-auto flex w-full max-w-6xl flex-col">
        <header className="flex items-center justify-between" aria-label="Waypoint">
          <div className="flex items-center gap-3">
            <WaypointLogo size="sidebar" markOnly priority />
            <span className="text-lg font-semibold tracking-tight">Waypoint</span>
          </div>
          <div className="flex items-center gap-1">
            <LocaleSwitcher locale={locale} />
            <ThemeSwitcher />
          </div>
        </header>
        <section className="flex flex-1 items-center justify-center py-12 sm:py-16">
          <section className="w-full max-w-2xl">
            <div className="space-y-5 px-6 sm:px-10">
              <Badge id="mvp-status" variant="secondary" className="w-fit">
                {copy.badge}
              </Badge>
              <div className="space-y-4">
                <h1 className="max-w-xl text-balance text-3xl leading-tight sm:text-5xl sm:leading-tight">
                  {copy.title}
                </h1>
                <p className="max-w-xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg">
                  {copy.description}
                </p>
              </div>
            </div>
            <div className="mt-6 px-6 sm:px-10">
              <p className="text-pretty text-sm leading-6 text-muted-foreground">{copy.supporting}</p>
            </div>
            <div className="mt-8 flex flex-col items-stretch gap-3 px-6 sm:flex-row sm:items-center sm:px-10">
              <Button asChild className="sm:w-auto">
                <Link href="/auth?mode=login">{copy.action}</Link>
              </Button>
              <span className="text-sm text-muted-foreground">{copy.availability}</span>
            </div>
          </section>
        </section>
        <footer className="text-sm text-muted-foreground">© {new Date().getFullYear()} Waypoint</footer>
      </div>
    </main>
  )
}
