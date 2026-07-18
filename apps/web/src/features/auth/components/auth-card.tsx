import type { ReactNode } from "react"

export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <section className="auth-card">
      <header className="space-y-2">
        <h1
          className="text-balance text-2xl font-semibold leading-tight tracking-tight"
          aria-live="polite"
        >
          {title}
        </h1>
        <p className="text-pretty text-sm leading-6 text-slate-300/85">{description}</p>
      </header>
      <div className="mt-7">{children}</div>
      {footer ? (
        <footer className="mt-7 border-t border-border/70 pt-5 text-center">{footer}</footer>
      ) : null}
    </section>
  )
}
