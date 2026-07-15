import { Badge } from "@learn2future/ui/components/ui/badge"

import { AdminPage } from "@/features/admin/components/page"
import { createServiceSupabaseClient } from "@learn2future/database/server"

export default async function AdminSystemPage() {
  const db = createServiceSupabaseClient()
  const [{ error: databaseError }, { count: failedEntities }] = await Promise.all([
    db.from("ai_requests").select("id", { head: true, count: "exact" }).limit(1),
    db.from("ai_requests").select("id", { head: true, count: "exact" }).eq("status", "error"),
  ])
  const isProduction = process.env.VERCEL_ENV === "production"

  return (
    <AdminPage
      title="Система"
      description="Состояние инфраструктуры без раскрытия секретных данных окружения."
    >
      <dl className="divide-y divide-border/70 border-y border-border/70">
        <div className="grid gap-2 py-4 sm:grid-cols-[13rem_1fr]">
          <dt className="text-sm font-medium">Развёртывание</dt>
          <dd className="flex flex-wrap items-center gap-3 text-sm">
            <Badge variant="secondary">
              {isProduction ? "Рабочая среда" : "Предпросмотр или локальная среда"}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {process.env.VERCEL_GIT_COMMIT_SHA ??
                process.env.RAILWAY_GIT_COMMIT_SHA ??
                "нет данных"}
            </span>
          </dd>
        </div>
        <div className="grid gap-2 py-4 sm:grid-cols-[13rem_1fr]">
          <dt className="text-sm font-medium">База данных</dt>
          <dd className="text-sm">
            <Badge variant={databaseError ? "destructive" : "secondary"}>
              {databaseError ? "Недоступна" : "Доступна"}
            </Badge>
          </dd>
        </div>
        <div className="grid gap-2 py-4 sm:grid-cols-[13rem_1fr]">
          <dt className="text-sm font-medium">Провайдеры наставника</dt>
          <dd className="space-y-1 text-sm text-muted-foreground">
            <p>OpenRouter: {process.env.OPENROUTER_API_KEY ? "подключён" : "не подключён"}</p>
            <p>OpenAI: {process.env.OPENAI_API_KEY ? "подключён" : "не подключён"}</p>
            <p>
              Аварийное отключение:{" "}
              {process.env.AI_KILL_SWITCH === "true" ? "включено" : "выключено"}
            </p>
          </dd>
        </div>
        <div className="grid gap-2 py-4 sm:grid-cols-[13rem_1fr]">
          <dt className="text-sm font-medium">Ошибки запросов</dt>
          <dd className="text-sm">{failedEntities ?? 0}</dd>
        </div>
      </dl>
      <p className="text-sm leading-6 text-muted-foreground">
        Аварийное отключение наставника, бюджет и повторная обработка относятся к опасным действиям:
        они доступны только суперадминистратору с обязательной причиной и записью в журнале.
      </p>
    </AdminPage>
  )
}
