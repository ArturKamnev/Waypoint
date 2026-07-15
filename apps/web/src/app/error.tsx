"use client"

import { ErrorState } from "@/components/system-states"

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className="min-h-dvh px-5">
      <ErrorState onRetry={reset} />
    </main>
  )
}
