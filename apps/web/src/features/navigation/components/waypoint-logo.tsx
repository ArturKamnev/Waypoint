"use client"

import Image from "next/image"
import { useTheme } from "next-themes"

import { cn } from "@learn2future/ui/lib/utils"

import { useHydrated } from "@/components/use-hydrated"

type WaypointLogoSize = "compact" | "sidebar" | "navigation" | "auth" | "hero"

const dimensions: Record<WaypointLogoSize, number> = {
  compact: 42,
  sidebar: 30,
  navigation: 56,
  auth: 92,
  hero: 128,
}

interface WaypointLogoProps {
  size?: WaypointLogoSize
  className?: string
  priority?: boolean
  markOnly?: boolean
}

/** Uses the supplied source logo and waits for the resolved client theme to avoid a wrong-theme flash. */
export function WaypointLogo({
  size = "navigation",
  className,
  priority = false,
  markOnly = false,
}: WaypointLogoProps) {
  const { resolvedTheme } = useTheme()
  const mounted = useHydrated()
  const dimension = dimensions[size]

  if (markOnly) {
    return (
      <span
        className={cn("relative block h-[30px] w-[46px] shrink-0 overflow-hidden", className)}
        aria-busy={!mounted}
      >
        {mounted ? (
          <Image
            src={
              resolvedTheme === "dark"
                ? "/brand/waypoint-logo-light.png"
                : "/brand/waypoint-logo-dark.png"
            }
            alt="Waypoint — персональный навигатор в обучении"
            width={120}
            height={120}
            priority={priority}
            className="absolute left-1/2 top-[-34px] size-[120px] max-w-none -translate-x-1/2 object-contain"
          />
        ) : null}
      </span>
    )
  }

  return (
    <span
      className={cn("relative block shrink-0 overflow-hidden", className)}
      style={{ width: dimension, height: dimension }}
      aria-busy={!mounted}
    >
      {mounted ? (
        <Image
          src={
            resolvedTheme === "dark"
              ? "/brand/waypoint-logo-light.png"
              : "/brand/waypoint-logo-dark.png"
          }
          alt="Waypoint — персональный навигатор в обучении"
          width={dimension}
          height={dimension}
          priority={priority}
          className="size-full object-contain"
        />
      ) : null}
    </span>
  )
}
