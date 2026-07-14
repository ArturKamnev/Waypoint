import { Input } from "@learn2future/ui/components/ui/input"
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

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const params = await searchParams
  const db = createServiceSupabaseClient()
  let query = db
    .from("admin_audit_logs")
    .select(
      "id, actor_user_id, actor_role, action, entity_type, entity_id, reason, request_id, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(100)
  if (params.q)
    query = query.or(
      `request_id.ilike.%${params.q.trim()}%,action.ilike.%${params.q.trim()}%,entity_id.ilike.%${params.q.trim()}%`,
    )
  const { data, error } = await query
  if (error) throw error
  return (
    <AdminPage
      title="Журнал действий"
      description="Журнал неизменяем через интерфейс; снимки до/после проходят редактирование секретов."
    >
      <form className="flex gap-2">
        <Input
          name="q"
          defaultValue={params.q}
          placeholder="Request ID, действие или сущность"
          className="max-w-sm"
        />
        <button className="rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
          Найти
        </button>
      </form>
      <div className="overflow-x-auto rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Дата</TableHead>
              <TableHead>Действие</TableHead>
              <TableHead>Сущность</TableHead>
              <TableHead>Причина</TableHead>
              <TableHead>Request ID</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.length ? (
              data.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{formatDate(row.created_at)}</TableCell>
                  <TableCell>{row.action}</TableCell>
                  <TableCell>
                    {row.entity_type}
                    {row.entity_id ? ` · ${row.entity_id}` : ""}
                  </TableCell>
                  <TableCell>{row.reason ?? "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{row.request_id}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  Административных действий пока нет.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </AdminPage>
  )
}
