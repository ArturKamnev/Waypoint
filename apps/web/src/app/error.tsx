"use client"

import { PublicErrorState } from "@/components/public-system-state"

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className="min-h-dvh px-5">
      <PublicErrorState onRetry={reset} />
    </main>
  )
}
