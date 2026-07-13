import Link from "next/link"
import type { ReactNode } from "react"

import { PRODUCT_NAME } from "@learn2future/core"
import { DotPattern } from "@learn2future/ui/components/magicui/dot-pattern"

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-dvh overflow-hidden px-4 py-6 sm:px-6 sm:py-10">
      <DotPattern className="-z-10 text-primary/10" />
      <div className="mx-auto flex w-full max-w-5xl flex-col">
        <Link
          href="/"
          className="flex w-fit items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground shadow-sm">
            L2F
          </span>
          <span className="font-semibold">{PRODUCT_NAME}</span>
        </Link>
        <section className="flex flex-1 items-center justify-center py-10 sm:py-14">
          <div className="w-full max-w-md">{children}</div>
        </section>
      </div>
    </main>
  )
}
