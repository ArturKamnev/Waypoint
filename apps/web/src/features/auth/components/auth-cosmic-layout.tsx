"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import type { ReactNode } from "react"
import { ThemeSwitcher } from "@/features/navigation/components/theme-switcher"
import { WaypointLogo } from "@/features/navigation/components/waypoint-logo"
import { AuthGlassPanel } from "./auth-glass-panel"
import { AuthRouteContent } from "./auth-route-content"

const AuthCosmicScene = dynamic(() => import("./cosmic-scene/AuthCosmicScene"), { ssr: false })

export function AuthCosmicLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-cosmic-shell relative isolate min-h-dvh overflow-hidden bg-[#050812] text-foreground">
      <div className="auth-cosmic-poster absolute inset-0 z-0" aria-hidden="true" />
      <AuthCosmicScene />
      <div className="auth-cosmic-readability absolute inset-0 z-[2]" aria-hidden="true" />
      <div className="auth-cosmic-vignette absolute inset-0 z-[2]" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col px-4 py-4 sm:px-8 sm:py-7 lg:px-12">
        <header className="flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg text-white/90 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07101f]"
            aria-label="Waypoint: на главную"
          >
            <WaypointLogo size="sidebar" markOnly priority />
            <span className="text-lg font-semibold tracking-tight">Waypoint</span>
          </Link>
          <ThemeSwitcher />
        </header>
        <section className="flex flex-1 items-center py-8 sm:py-10 lg:py-14">
          <AuthGlassPanel><AuthRouteContent>{children}</AuthRouteContent></AuthGlassPanel>
        </section>
      </div>
    </main>
  )
}
