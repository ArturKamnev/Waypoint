import type { Metadata } from "next"
import { cookies, headers } from "next/headers"

import { DemoWorkspace } from "@/features/demo/components/demo-workspace"
import { demoFixtures } from "@/features/demo/data"
import { ThemeSwitcher } from "@/features/navigation/components/theme-switcher"
import { WaypointLogo } from "@/features/navigation/components/waypoint-logo"
import { LocalePreference } from "@/features/presentation/components/locale-preference"
import { LocaleSwitcher } from "@/features/presentation/components/locale-switcher"
import { LOCALE_COOKIE, resolveLocale } from "@/features/presentation/locale"

export const metadata: Metadata = {
  title: "Waypoint demo",
  description: "A prepared, read-only Waypoint learning project.",
}

/** This public route reads only the shared locale preference and local typed fixtures. */
export default async function DemoPage() {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()])
  const locale = resolveLocale({
    cookie: cookieStore.get(LOCALE_COOKIE)?.value,
    acceptLanguage: requestHeaders.get("accept-language"),
  })
  const fixture = demoFixtures[locale]

  return (
    <main className="min-h-dvh bg-background px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
      <LocalePreference locale={locale} />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header
          className="flex items-center justify-between gap-3 border-b pb-4"
          aria-label="Waypoint"
        >
          <div className="flex items-center gap-3">
            <WaypointLogo size="sidebar" markOnly priority />
            <span className="text-lg font-semibold tracking-tight">Waypoint</span>
          </div>
          <div className="flex items-center gap-1">
            <LocaleSwitcher locale={locale} />
            <ThemeSwitcher />
          </div>
        </header>

        <DemoWorkspace fixture={fixture} />

        <footer className="border-t pt-5 text-sm leading-6 text-muted-foreground">
          {fixture.footer}
        </footer>
      </div>
    </main>
  )
}
