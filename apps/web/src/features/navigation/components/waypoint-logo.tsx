"use client"

import Image from "next/image"
import { cn } from "@learn2future/ui/lib/utils"

import { useDocumentMessages } from "@/features/presentation/components/use-document-locale"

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
  const dimension = dimensions[size]
  const { common: copy } = useDocumentMessages()

  if (markOnly) {
    return (
      <span className={cn("relative block size-10 shrink-0 overflow-hidden", className)}>
        <LogoImage theme="light" priority={priority} alt={copy.logoAlt} className="top-[-29px]" />
        <LogoImage theme="dark" priority={priority} alt="" className="top-[-29px]" />
      </span>
    )
  }

  return (
    <span
      className={cn("relative block shrink-0 overflow-hidden", className)}
      style={{ width: dimension, height: dimension }}
    >
      <LogoImage theme="light" priority={priority} dimension={dimension} alt={copy.logoAlt} />
      <LogoImage theme="dark" priority={priority} dimension={dimension} alt="" />
    </span>
  )
}

function LogoImage({
  theme,
  priority,
  alt,
  dimension = 120,
  className,
}: {
  theme: "light" | "dark"
  priority: boolean
  alt: string
  dimension?: number
  className?: string
}) {
  const mark = dimension === 120
  return (
    <Image
      src={theme === "dark" ? "/brand/waypoint-logo-light.png" : "/brand/waypoint-logo-dark.png"}
      alt={alt}
      width={dimension}
      height={dimension}
      priority={priority}
      className={cn(
        "absolute object-contain opacity-100 transition-opacity duration-200 motion-reduce:transition-none",
        mark ? "left-1/2 size-[120px] max-w-none -translate-x-1/2" : "inset-0 size-full",
        theme === "light" ? "dark:opacity-0" : "opacity-0 dark:opacity-100",
        className,
      )}
    />
  )
}
