"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"

import { Button } from "@learn2future/ui/components/ui/button"

import { ThemeSwitcher } from "@/features/navigation/components/theme-switcher"
import { WaypointLogo } from "@/features/navigation/components/waypoint-logo"
import { LocalePreference } from "@/features/presentation/components/locale-preference"
import { LocaleSwitcher } from "@/features/presentation/components/locale-switcher"
import type { Locale } from "@/features/presentation/locale"
import { getMessages } from "@/features/presentation/messages"

import { getAuthMode, type AuthMode } from "../auth-mode"
import type { AuthCopy } from "../copy"
import { AuthBackgroundMedia } from "./auth-background-media"
import { AuthGlassPanel } from "./auth-glass-panel"

type AuthExperienceContextValue = {
  mode: AuthMode
  setMode: (mode: AuthMode) => void
  copy: AuthCopy
}
const AuthExperienceContext = createContext<AuthExperienceContextValue | null>(null)

export function useAuthExperience() {
  const context = useContext(AuthExperienceContext)
  if (!context) throw new Error("useAuthExperience must be used within AuthExperienceShell")
  return context
}

export function AuthExperienceShell({ children, locale }: { children: ReactNode; locale: Locale }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [mode, setLocalMode] = useState(getAuthMode(searchParams.get("mode")))
  const copy = getMessages(locale).auth

  useEffect(() => {
    const syncModeFromHistory = () =>
      setLocalMode(getAuthMode(new URLSearchParams(window.location.search).get("mode")))
    window.addEventListener("popstate", syncModeFromHistory)
    return () => window.removeEventListener("popstate", syncModeFromHistory)
  }, [])

  const setMode = useCallback(
    (nextMode: AuthMode) => {
      const nextSearchParams = new URLSearchParams(window.location.search)
      nextSearchParams.set("mode", nextMode)
      setLocalMode(nextMode)
      window.history.pushState(null, "", `${pathname}?${nextSearchParams.toString()}`)
    },
    [pathname],
  )

  return (
    <AuthExperienceContext.Provider value={{ mode, setMode, copy }}>
      <main className="auth-cosmic-shell relative isolate min-h-dvh overflow-x-hidden bg-[#06080d] text-white">
        <LocalePreference locale={locale} />
        <AuthBackgroundMedia mode={mode} />
        <div className="auth-background-readability absolute inset-0 z-[1]" aria-hidden="true" />
        <div className="auth-background-vignette absolute inset-0 z-[1]" aria-hidden="true" />
        <div className="relative z-10 mx-auto flex min-h-dvh w-full flex-col box-border px-4 py-4 sm:px-8 sm:py-7 lg:px-12 xl:px-[clamp(3rem,10vw,12rem)]">
          <header className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="flex items-center gap-3 rounded-lg text-white/90 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#17100a]"
              aria-label={copy.homeLink}
            >
              <WaypointLogo size="sidebar" markOnly priority />
              <span className="text-lg font-semibold tracking-tight">Waypoint</span>
            </Link>
            <div className="flex items-center gap-1">
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/demo">{copy.demoLink}</Link>
              </Button>
              <LocaleSwitcher locale={locale} />
              <ThemeSwitcher />
            </div>
          </header>
          <section className="flex min-h-0 flex-1 items-center py-8 sm:py-10 lg:py-14">
            <AuthGlassPanel>{children}</AuthGlassPanel>
          </section>
        </div>
      </main>
    </AuthExperienceContext.Provider>
  )
}
