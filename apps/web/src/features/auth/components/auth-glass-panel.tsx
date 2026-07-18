import type { ReactNode } from "react"
import { cn } from "@learn2future/ui/lib/utils"

export function AuthGlassPanel({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        "auth-glass-panel relative w-full max-w-[440px] overflow-y-auto rounded-[30px] px-7 py-8 sm:px-9 sm:py-9",
        className,
      )}
    >
      <span className="auth-glass-inner-highlight" aria-hidden="true" />
      <div className="auth-glass-content relative z-[1]" data-auth-form-panel>
        {children}
      </div>
    </section>
  )
}
