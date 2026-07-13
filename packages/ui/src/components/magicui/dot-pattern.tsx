import type { SVGProps } from "react"

import { cn } from "@learn2future/ui/lib/utils"

export interface DotPatternProps extends SVGProps<SVGSVGElement> {
  width?: number
  height?: number
  dotRadius?: number
  patternId?: string
}

/**
 * Static adaptation of Magic UI's Dot Pattern. It intentionally omits glow and
 * motion so the product shell has one quiet decorative detail at no runtime cost.
 */
export function DotPattern({
  width = 24,
  height = 24,
  dotRadius = 1,
  patternId = "learn2future-dot-pattern",
  className,
  ...props
}: DotPatternProps) {
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 size-full", className)}
      {...props}
    >
      <defs>
        <pattern id={patternId} width={width} height={height} patternUnits="userSpaceOnUse">
          <circle cx={dotRadius} cy={dotRadius} r={dotRadius} fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  )
}
