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
import { getMessages } from "@/features/presentation/messages"
import { getCurrentLocale } from "@/i18n/server"

export default async function AdminAiRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>
}) {
  const [params, locale] = await Promise.all([searchParams, getCurrentLocale()])
  const { admin: copy } = getMessages(locale)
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
      title={copy.aiRequests}
      description={copy.aiRequestsDescription}
    >
      <form className="flex flex-wrap gap-2" aria-label={copy.requestFilters}>
        <label htmlFor="request-search" className="sr-only">
          {copy.requestOrUser}
        </label>
        <Input
          id="request-search"
          name="q"
          defaultValue={params.q}
          placeholder={copy.requestOrUser}
          className="max-w-sm"
        />
        <label htmlFor="request-status" className="sr-only">
          {copy.status}
        </label>
        <select
          id="request-status"
          name="status"
          defaultValue={params.status}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">{copy.allRequestStatuses}</option><option value="success">{copy.success}</option><option value="error">{copy.error}</option>
        </select>
        <Button type="submit">{copy.filter}</Button>
      </form>
      <div className="overflow-x-auto border-y border-border/70">
        <Table>
          <TableHeader className="sticky top-0 bg-background">
            <TableRow>
              <TableHead>{copy.requestId}</TableHead><TableHead>{copy.task}</TableHead><TableHead>{copy.model}</TableHead><TableHead>{copy.status}</TableHead><TableHead>{copy.error}</TableHead><TableHead>{copy.latency}</TableHead><TableHead>{copy.date}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.length ? (
              data.map((row) => (
                <TableRow key={row.request_id}>
                  <TableCell className="font-mono text-xs">{row.request_id}</TableCell>
                  <TableCell>{copy.serviceTask}</TableCell>
                  <TableCell>{row.actual_model ?? row.requested_model}</TableCell>
                  <TableCell>{row.status === "success" ? copy.success : copy.error}</TableCell>
                  <TableCell>{row.error_code ?? "—"}</TableCell>
                  <TableCell>{row.latency_ms} {copy.latencyUnit}</TableCell>
                  <TableCell>{formatDate(row.created_at)}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  {copy.requestsNotFound}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </AdminPage>
  )
}
