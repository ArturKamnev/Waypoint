import { Badge } from "@learn2future/ui/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@learn2future/ui/components/ui/card"
import { createServiceSupabaseClient } from "@learn2future/database/server"

import { AdminPage } from "@/features/admin/components/page"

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
      description="Состояние инфраструктуры без раскрытия environment secrets."
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Deployment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <Badge>{isProduction ? "Production" : "Preview / local"}</Badge>
            </div>
            <p className="break-all font-mono text-xs">
              {process.env.VERCEL_GIT_COMMIT_SHA ??
                process.env.RAILWAY_GIT_COMMIT_SHA ??
                "неизвестно"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Supabase</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <Badge variant={databaseError ? "destructive" : "default"}>
              {databaseError ? "Недоступен" : "Доступен"}
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Провайдеры AI</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>OpenRouter: {process.env.OPENROUTER_API_KEY ? "подключён" : "не подключён"}</p>
            <p>OpenAI: {process.env.OPENAI_API_KEY ? "подключён" : "не подключён"}</p>
            <p>Kill switch: {process.env.AI_KILL_SWITCH === "true" ? "включён" : "выключен"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Ошибочные сущности</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">{failedEntities ?? 0}</CardContent>
        </Card>
      </div>
      <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
        Отключение AI, изменение бюджета, очистка breaker и повторная обработка относятся к опасной
        зоне: требуют суперадминистратора, причину, подтверждение и аудит. Environment secrets здесь
        не редактируются.
      </p>
    </AdminPage>
  )
}
