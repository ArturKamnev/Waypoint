import Link from "next/link"
import type { ReactNode } from "react"
import { ThemeSwitcher } from "@/features/navigation/components/theme-switcher"
import { WaypointLogo } from "@/features/navigation/components/waypoint-logo"

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh bg-background px-5 py-5 sm:px-8 sm:py-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col">
        <header className="flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Waypoint: на главную"
          >
            <WaypointLogo size="sidebar" markOnly priority />
            <span className="text-lg font-semibold tracking-tight">Waypoint</span>
          </Link>
          <ThemeSwitcher />
        </header>
        <section className="flex flex-1 items-center justify-center py-12 sm:py-16">
          <div className="w-full max-w-md">{children}</div>
        </section>
      </div>
    </main>
  )
}
