import { Input } from "@learn2future/ui/components/ui/input"
import { Button } from "@learn2future/ui/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@learn2future/ui/components/ui/table"
import { createServiceSupabaseClient } from "@learn2future/database/server"

import { AdminPage, formatDate } from "@/features/admin/components/page"

const taskLabels: Record<string, string> = {
  roadmap_generation: "Учебный маршрут",
  roadmap_review: "Проверка маршрута",
  lesson_generation: "Создание урока",
  practice_generation: "Практическое задание",
  answer_evaluation: "Проверка ответа",
  evaluation_review: "Дополнительная проверка",
}

export default async function AdminAiRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>
}) {
  const params = await searchParams
  const db = createServiceSupabaseClient()
  let request = db
    .from("ai_requests")
    .select(
      "request_id, user_id, project_id, task_type, provider, requested_model, actual_model, status, error_code, latency_ms, repair_attempted, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(100)
  if (params.q)
    request = request.or(`request_id.ilike.%${params.q.trim()}%,user_id.eq.${params.q.trim()}`)
  if (params.status) request = request.eq("status", params.status)
  const { data, error } = await request
  if (error) throw error
  return (
    <AdminPage
      title="Запросы наставника"
      description="Журнал содержит только безопасные служебные метаданные и не включает личные ответы."
    >
      <form className="flex flex-wrap gap-2" aria-label="Фильтры запросов наставника">
        <label htmlFor="request-search" className="sr-only">
          Идентификатор запроса или пользователя
        </label>
        <Input
          id="request-search"
          name="q"
          defaultValue={params.q}
          placeholder="Идентификатор запроса или пользователя"
          className="max-w-sm"
        />
        <label htmlFor="request-status" className="sr-only">
          Статус запроса
        </label>
        <select
          id="request-status"
          name="status"
          defaultValue={params.status}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">Все статусы</option>
          <option value="success">Успех</option>
          <option value="error">Ошибка</option>
        </select>
        <Button type="submit">Фильтровать</Button>
      </form>
      <div className="overflow-x-auto border-y border-border/70">
        <Table>
          <TableHeader className="sticky top-0 bg-background">
            <TableRow>
              <TableHead>Идентификатор</TableHead>
              <TableHead>Задача</TableHead>
              <TableHead>Модель</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead>Ошибка</TableHead>
              <TableHead>Задержка</TableHead>
              <TableHead>Дата</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.length ? (
              data.map((row) => (
                <TableRow key={row.request_id}>
                  <TableCell className="font-mono text-xs">{row.request_id}</TableCell>
                  <TableCell>{taskLabels[row.task_type] ?? "Служебная задача"}</TableCell>
                  <TableCell>{row.actual_model ?? row.requested_model}</TableCell>
                  <TableCell>{row.status === "success" ? "Успех" : "Ошибка"}</TableCell>
                  <TableCell>{row.error_code ?? "—"}</TableCell>
                  <TableCell>{row.latency_ms} мс</TableCell>
                  <TableCell>{formatDate(row.created_at)}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  Запросы не найдены.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </AdminPage>
  )
}
