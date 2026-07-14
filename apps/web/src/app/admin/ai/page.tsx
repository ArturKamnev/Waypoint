import { Badge } from "@learn2future/ui/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@learn2future/ui/components/ui/card"

import { AdminPage, formatDate } from "@/features/admin/components/page"
import { createServiceSupabaseClient } from "@learn2future/database/server"

export default async function AdminAiPage() {
  const { data: configs, error } = await createServiceSupabaseClient()
    .from("ai_runtime_config")
    .select("id, version, status, change_reason, created_at, activated_at, archived_at")
    .order("version", { ascending: false })
    .limit(30)
  if (error) throw error
  return (
    <AdminPage
      title="AI и модели"
      description="Активная конфигурация неизменяема: создайте черновик, проверьте его и активируйте новую версию."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Провайдеры</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>OpenRouter: {process.env.OPENROUTER_API_KEY ? "подключён" : "не подключён"}</p>
            <p>OpenAI: {process.env.OPENAI_API_KEY ? "подключён" : "не подключён"}</p>
            <p className="text-xs text-muted-foreground">
              Значения ключей никогда не передаются в интерфейс.
            </p>
          </CardContent>
        </Card>
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>История конфигураций</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {configs?.length ? (
              configs.map((config) => (
                <div
                  key={config.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm"
                >
                  <span>
                    Версия {config.version} · {config.change_reason}
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge variant={config.status === "active" ? "default" : "secondary"}>
                      {config.status === "active"
                        ? "Активна"
                        : config.status === "draft"
                          ? "Черновик"
                          : "Архив"}
                    </Badge>
                    {formatDate(config.activated_at ?? config.created_at)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                Нет сохранённых конфигураций. Router использует безопасную environment-конфигурацию.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Параметры, доступные для версии</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm md:grid-cols-2">
          <p>Режим, включение AI и kill switch</p>
          <p>Основные и fallback-модели по типу задачи</p>
          <p>Timeout, лимит токенов и попытки</p>
          <p>Repair, deterministic fallback и circuit breaker</p>
          <p>Дневные лимиты, глобальный бюджет и пороги review</p>
          <p>Только русский ответ и кеш capabilities</p>
        </CardContent>
      </Card>
    </AdminPage>
  )
}
