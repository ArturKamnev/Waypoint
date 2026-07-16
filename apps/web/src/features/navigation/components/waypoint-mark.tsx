import { cn } from "@learn2future/ui/lib/utils"

/** A quiet route cue used only where Waypoint needs to signal a next step. */
export function WaypointMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex items-center gap-1.5 text-primary", className)}
    >
      <span className="size-2 rounded-full bg-current" />
      <span className="h-px w-5 bg-current/55" />
      <span className="size-1.5 rounded-full border border-current/70" />
    </span>
  )
}
