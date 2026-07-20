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

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const [params, locale] = await Promise.all([searchParams, getCurrentLocale()])
  const { admin: copy } = getMessages(locale)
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
      title={copy.audit}
      description={copy.auditDescription}
    >
      <form className="flex gap-2" aria-label={copy.auditSearch}>
        <label htmlFor="audit-search" className="sr-only">
          {copy.auditSearch}
        </label>
        <Input
          id="audit-search"
          name="q"
          defaultValue={params.q}
          placeholder={copy.auditPlaceholder}
          className="max-w-sm"
        />
        <Button type="submit">{copy.find}</Button>
      </form>
      <div className="overflow-x-auto border-y border-border/70">
        <Table>
          <TableHeader className="sticky top-0 bg-background">
            <TableRow>
              <TableHead>{copy.date}</TableHead><TableHead>{copy.action}</TableHead><TableHead>{copy.entity}</TableHead><TableHead>{copy.reason}</TableHead><TableHead>{copy.requestId}</TableHead>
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
                  {copy.auditEmpty}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </AdminPage>
  )
}
