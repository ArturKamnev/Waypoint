import { Skeleton } from "@learn2future/ui/components/ui/skeleton"

import { AuthCard } from "@/features/auth/components/auth-card"

export default function AuthLoading() {
  return (
    <AuthCard
      title="Готовим вход"
      description="Проверяем безопасное соединение с Waypoint."
    >
      <div className="space-y-4" aria-live="polite" aria-label="Загрузка">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </AuthCard>
  )
}
