"use client"

import Link from "next/link"
import type { ReactNode } from "react"

import { AlertTriangle, FileQuestion } from "lucide-react"

import { Button } from "@learn2future/ui/components/ui/button"
import { Skeleton } from "@learn2future/ui/components/ui/skeleton"

import { useDocumentMessages } from "@/features/presentation/components/use-document-locale"

export function PublicPageLoading() {
  const { common } = useDocumentMessages()
  return (
    <section className="mx-auto w-full max-w-3xl space-y-5 py-8" aria-live="polite" aria-label={common.pageLoading}>
      <p className="text-sm text-muted-foreground">{common.pageLoading}</p>
      <Skeleton className="h-8 w-52" />
      <Skeleton className="h-5 w-full" />
      <Skeleton className="h-5 w-4/5" />
    </section>
  )
}

export function PublicErrorState({ onRetry }: { onRetry: () => void }) {
  const { common } = useDocumentMessages()
  return <PublicState icon={<AlertTriangle className="size-5" />} title={common.errorTitle} description={common.errorDescription} action={<Button onClick={onRetry}>{common.retry}</Button>} />
}

export function PublicNotFoundState() {
  const { common } = useDocumentMessages()
  return <PublicState icon={<FileQuestion className="size-5" />} title={common.notFoundTitle} description={common.notFoundDescription} action={<Button asChild><Link href="/">{common.backHome}</Link></Button>} />
}

function PublicState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action: ReactNode }) {
  return <section className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-start justify-center gap-4 py-12 sm:py-16"><span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground" aria-hidden="true">{icon}</span><div className="space-y-2"><h1 className="text-2xl font-semibold tracking-tight">{title}</h1><p className="text-sm leading-6 text-muted-foreground">{description}</p></div>{action}</section>
}
