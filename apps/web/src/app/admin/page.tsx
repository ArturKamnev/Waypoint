import { Badge } from "@learn2future/ui/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"

import { AdminPage } from "@/features/admin/components/page"
import { getAdminDashboard } from "@/features/admin/repository"

const labels: Record<string, string> = {
  users: "Пользователи",
  activeUsers: "Активные пользователи",
  projects: "Проекты",
  roadmaps: "Маршруты",
  lessons: "Уроки",
  practiceTasks: "Задания",
  evaluations: "Проверки",
  aiRequestsToday: "AI-запросы сегодня",
  aiSuccessToday: "Успешные AI-запросы",
  aiFailureToday: "Неуспешные AI-запросы",
  fallbackToday: "Детерминированный fallback",
  errors24h: "Ошибки за 24 часа",
}

export default async function AdminOverviewPage() {
  const { metrics, activeConfig } = await getAdminDashboard()
  const data = (
    metrics && typeof metrics === "object" && !Array.isArray(metrics) ? metrics : {}
  ) as Record<string, string | number>
  const configMode =
    activeConfig?.config &&
    typeof activeConfig.config === "object" &&
    !Array.isArray(activeConfig.config) &&
    "mode" in activeConfig.config
      ? activeConfig.config.mode
      : null
  return (
    <AdminPage
      title="Обзор"
      description="Операционные показатели рассчитываются на сервере агрегированным запросом."
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Object.entries(labels).map(([key, label]) => (
          <Card key={key}>
            <CardHeader className="pb-2">
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-2xl">{String(data[key] ?? 0)}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Текущий AI-режим</CardTitle>
            <CardDescription>Активная версия и состояние не раскрывают секреты.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Badge variant={activeConfig ? "default" : "secondary"}>
              {activeConfig ? `Версия ${activeConfig.version}` : "Только environment fallback"}
            </Badge>
            <p className="text-sm">
              Режим:{" "}
              {configMode === "free_alpha"
                ? "Свободная альфа"
                : configMode
                  ? "Стабильный"
                  : "Не настроен"}
            </p>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Последние критические ошибки</CardTitle>
            <CardDescription>
              Подробности доступны в журнале AI-запросов после появления записей.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Нет доступных для отображения ошибок. Метрика ошибок за 24 часа:{" "}
              {String(data.errors24h ?? 0)}.
            </p>
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  )
}
