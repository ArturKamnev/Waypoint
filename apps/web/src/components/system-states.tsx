"use client"

import Link from "next/link"
import type { ReactNode } from "react"

import { AlertTriangle, FileQuestion, LoaderCircle, ShieldOff, WifiOff } from "lucide-react"

import { Button } from "@learn2future/ui/components/ui/button"
import { Skeleton } from "@learn2future/ui/components/ui/skeleton"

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

export function PageLoading({ label = "Загрузка" }: { label?: string }) {
  return (
    <section
      className="mx-auto w-full max-w-3xl space-y-5 py-8"
      aria-live="polite"
      aria-label={label}
    >
      <p className="text-sm text-muted-foreground">{label}</p>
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

export function InlineLoading({ label = "Загрузка" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground" role="status">
      <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      {label}
    </span>
  )
}

export function EmptyState({
  title = "Пока ничего нет",
  description,
  action,
}: {
  title?: string
  description: string
  action?: StateAction | undefined
}) {
  return (
    <StateLayout
      icon={<FileQuestion className="size-5" aria-hidden="true" />}
      title={title}
      description={description}
      action={action}
    />
  )
}

export function ErrorState({
  title = "Не удалось загрузить страницу",
  description = "Попробуйте ещё раз. Если проблема сохранится, вернитесь позже.",
  onRetry,
}: {
  title?: string
  description?: string
  onRetry?: () => void
}) {
  return (
    <StateLayout
      icon={<AlertTriangle className="size-5" aria-hidden="true" />}
      title={title}
      description={description}
      action={onRetry ? { label: "Попробовать снова", onClick: onRetry } : undefined}
    />
  )
}

export function AccessDenied() {
  return (
    <StateLayout
      icon={<ShieldOff className="size-5" aria-hidden="true" />}
      title="У вас нет доступа к этому разделу"
      description="Вернитесь в доступную часть приложения."
      action={{ label: "Вернуться к обучению", href: "/dashboard" }}
    />
  )
}

export function NotFoundState() {
  return (
    <StateLayout
      icon={<FileQuestion className="size-5" aria-hidden="true" />}
      title="Страница не найдена"
      description="Возможно, адрес изменился или раздел был удалён."
      action={{ label: "Вернуться на главную", href: "/" }}
    />
  )
}

export function MaintenanceState() {
  return (
    <StateLayout
      icon={<AlertTriangle className="size-5" aria-hidden="true" />}
      title="Сервис временно недоступен"
      description="Мы уже работаем над восстановлением. Попробуйте вернуться немного позже."
    />
  )
}

export function OfflineState({ onRetry }: { onRetry?: () => void }) {
  return (
    <StateLayout
      icon={<WifiOff className="size-5" aria-hidden="true" />}
      title="Нет подключения к интернету"
      description="Проверьте соединение и попробуйте ещё раз."
      action={onRetry ? { label: "Попробовать снова", onClick: onRetry } : undefined}
    />
  )
}
