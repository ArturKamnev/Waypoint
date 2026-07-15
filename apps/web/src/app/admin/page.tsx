import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AdminPage } from "@/features/admin/components/page"
import { getAdminDashboard } from "@/features/admin/repository"

const labels: Record<string, string> = {
  users: "Пользователи",
  projects: "Направления",
  aiRequestsToday: "Запросы наставника сегодня",
  errors24h: "Ошибки за 24 часа",
  fallbackToday: "Резервные сценарии",
}

export default async function AdminOverviewPage() {
  const { metrics, activeConfig } = await getAdminDashboard()
  const data = (
    metrics && typeof metrics === "object" && !Array.isArray(metrics) ? metrics : {}
  ) as Record<string, string | number>
  const requests = Number(data.aiRequestsToday ?? 0)
  const successfulRequests = Number(data.aiSuccessToday ?? 0)
  const successPercent = requests > 0 ? Math.round((successfulRequests / requests) * 100) : 0
  const errors = Number(data.errors24h ?? data.aiFailureToday ?? 0)
  const values = [
    ["users", data.users ?? 0],
    ["projects", data.projects ?? 0],
    ["aiRequestsToday", requests],
    ["Успешные запросы", `${successPercent}%`],
    ["errors24h", errors],
    ["fallbackToday", data.fallbackToday ?? 0],
  ] as const

  return (
    <AdminPage
      title="Обзор"
      description="Ключевые показатели на текущий момент. Данные рассчитываются на сервере."
    >
      <section
        className="grid divide-y divide-border/70 border-y border-border/70 sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-6"
        aria-label="Ключевые показатели"
      >
        {values.map(([key, value]) => (
          <div key={key} className="min-w-0 px-4 py-4 first:pl-0 sm:first:pl-4 xl:first:pl-0">
            <p className="text-xs leading-5 text-muted-foreground">{labels[key] ?? key}</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">{String(value)}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-8 border-b border-border/70 pb-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <section aria-labelledby="attention-heading">
          <h2 id="attention-heading" className="text-base font-semibold">
            Требует внимания
          </h2>
          <div className="mt-3 border-t border-border/70">
            <div className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="text-sm font-medium">
                  {errors
                    ? "Есть ошибки в запросах наставника"
                    : "Критических проблем не обнаружено"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {errors
                    ? `За последние 24 часа зафиксировано ошибок: ${errors}.`
                    : "Продолжайте наблюдение в журнале запросов."}
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/ai/requests">Открыть запросы</Link>
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 py-4">
              <div>
                <p className="text-sm font-medium">Конфигурация наставника</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {activeConfig
                    ? `Активна версия ${activeConfig.version}.`
                    : "Используется безопасная конфигурация окружения."}
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/ai">Открыть настройки</Link>
              </Button>
            </div>
          </div>
        </section>

        <section aria-labelledby="quick-links-heading">
          <h2 id="quick-links-heading" className="text-base font-semibold">
            Быстрые переходы
          </h2>
          <nav className="mt-3 flex flex-col items-start gap-2" aria-label="Быстрые переходы">
            <Link
              className="text-sm text-primary underline-offset-4 hover:underline"
              href="/admin/users"
            >
              Пользователи
            </Link>
            <Link
              className="text-sm text-primary underline-offset-4 hover:underline"
              href="/admin/audit"
            >
              Журнал действий
            </Link>
            <Link
              className="text-sm text-primary underline-offset-4 hover:underline"
              href="/admin/system"
            >
              Система
            </Link>
          </nav>
        </section>
      </div>
    </AdminPage>
  )
}
