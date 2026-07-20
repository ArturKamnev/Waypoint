"use client"

import Link from "next/link"
import type { ReactNode } from "react"

import { AlertTriangle, FileQuestion, LoaderCircle, ShieldOff, WifiOff } from "lucide-react"

import { Button } from "@learn2future/ui/components/ui/button"
import { Skeleton } from "@learn2future/ui/components/ui/skeleton"

import { useDocumentMessages } from "@/features/presentation/components/use-document-locale"

type StateAction = {
  label: string
  href?: string
  onClick?: () => void
}

function StateActionButton({ action }: { action?: StateAction | undefined }) {
  if (!action) return null

  if (action.href) {
    return (
      <Button asChild>
        <Link href={action.href}>{action.label}</Link>
      </Button>
    )
  }

  return action.onClick ? (
    <Button type="button" onClick={action.onClick}>
      {action.label}
    </Button>
  ) : null
}

function StateLayout({
  icon,
  title,
  description,
  action,
  children,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: StateAction | undefined
  children?: ReactNode
}) {
  return (
    <section className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-start justify-center gap-4 py-12 sm:py-16">
      <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        {icon}
      </span>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      {children}
      <StateActionButton action={action} />
    </section>
  )
}

export function PageLoading({ label }: { label?: string }) {
  const { common } = useDocumentMessages()
  const resolvedLabel = label ?? common.loading
  return (
    <section
      className="mx-auto w-full max-w-3xl space-y-5 py-8"
      aria-live="polite"
      aria-label={resolvedLabel}
    >
      <p className="text-sm text-muted-foreground">{resolvedLabel}</p>
      <Skeleton className="h-8 w-52" />
      <Skeleton className="h-5 w-full" />
      <Skeleton className="h-5 w-4/5" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    </section>
  )
}

export function InlineLoading({ label }: { label?: string }) {
  const { common } = useDocumentMessages()
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground" role="status">
      <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      {label ?? common.loading}
    </span>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title?: string
  description: string
  action?: StateAction | undefined
}) {
  const { common } = useDocumentMessages()
  return (
    <StateLayout
      icon={<FileQuestion className="size-5" aria-hidden="true" />}
      title={title ?? common.emptyTitle}
      description={description}
      action={action}
    />
  )
}

export function ErrorState({
  title,
  description,
  onRetry,
}: {
  title?: string
  description?: string
  onRetry?: () => void
}) {
  const { common } = useDocumentMessages()
  return (
    <StateLayout
      icon={<AlertTriangle className="size-5" aria-hidden="true" />}
      title={title ?? common.errorTitle}
      description={description ?? common.errorDescription}
      action={onRetry ? { label: common.retry, onClick: onRetry } : undefined}
    />
  )
}

export function AccessDenied() {
  const { common } = useDocumentMessages()
  return (
    <StateLayout
      icon={<ShieldOff className="size-5" aria-hidden="true" />}
      title={common.accessDeniedTitle}
      description={common.accessDeniedDescription}
      action={{ label: common.backToLearning, href: "/dashboard" }}
    />
  )
}

export function NotFoundState() {
  const { common } = useDocumentMessages()
  return (
    <StateLayout
      icon={<FileQuestion className="size-5" aria-hidden="true" />}
      title={common.notFoundTitle}
      description={common.notFoundDescription}
      action={{ label: common.backHome, href: "/" }}
    />
  )
}

export function MaintenanceState() {
  const { common } = useDocumentMessages()
  return (
    <StateLayout
      icon={<AlertTriangle className="size-5" aria-hidden="true" />}
      title={common.maintenanceTitle}
      description={common.maintenanceDescription}
    />
  )
}

export function OfflineState({ onRetry }: { onRetry?: () => void }) {
  const { common } = useDocumentMessages()
  return (
    <StateLayout
      icon={<WifiOff className="size-5" aria-hidden="true" />}
      title={common.offlineTitle}
      description={common.offlineDescription}
      action={onRetry ? { label: common.retry, onClick: onRetry } : undefined}
    />
  )
}
