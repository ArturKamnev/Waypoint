import { Badge } from "@learn2future/ui/components/ui/badge"
import { Button } from "@learn2future/ui/components/ui/button"
import { Input } from "@learn2future/ui/components/ui/input"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@learn2future/ui/components/ui/pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@learn2future/ui/components/ui/table"
import Link from "next/link"

import { AdminPage, formatDate } from "@/features/admin/components/page"
import { listAdminUsers } from "@/features/admin/repository"
import { getMessages } from "@/features/presentation/messages"
import { getCurrentLocale } from "@/i18n/server"

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; page?: string }>
}) {
  const [params, locale] = await Promise.all([searchParams, getCurrentLocale()])
  const { admin: copy } = getMessages(locale)
  const page = Math.max(1, Number(params.page ?? "1") || 1)
  const { users, total } = await listAdminUsers({
    ...(params.q ? { query: params.q } : {}),
    ...(params.role ? { role: params.role } : {}),
    ...(params.status ? { status: params.status } : {}),
    page,
    pageSize: 20,
  })
  const url = (next: number) =>
    `/admin/users?${new URLSearchParams({ ...(params.q ? { q: params.q } : {}), ...(params.role ? { role: params.role } : {}), ...(params.status ? { status: params.status } : {}), page: String(next) })}`
  return (
    <AdminPage
      title={copy.users}
      description={copy.usersDescription.replace("{count}", String(total))}
    >
      <form className="flex flex-wrap gap-2" aria-label={copy.userFilters}>
        <label htmlFor="user-search" className="sr-only">
          {copy.searchUsers}
        </label>
        <Input
          id="user-search"
          name="q"
          defaultValue={params.q}
          placeholder={copy.emailOrName}
          className="max-w-sm"
        />
        <label htmlFor="user-role" className="sr-only">
          {copy.role}
        </label>
        <select
          id="user-role"
          name="role"
          defaultValue={params.role}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">{copy.allRoles}</option>
          <option value="user">{copy.user}</option>
          <option value="admin">{copy.administrator}</option>
          <option value="superadmin">{copy.superadmin}</option>
        </select>
        <label htmlFor="user-status" className="sr-only">
          {copy.status}
        </label>
        <select
          id="user-status"
          name="status"
          defaultValue={params.status}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">{copy.allStatuses}</option>
          <option value="active">{copy.active}</option>
          <option value="suspended">{copy.suspended}</option>
          <option value="archived">{copy.archived}</option>
        </select>
        <Button type="submit">{copy.find}</Button>
      </form>
      <div className="overflow-x-auto border-y border-border/70">
        <Table>
          <TableHeader className="sticky top-0 bg-background">
            <TableRow>
              <TableHead>{copy.user}</TableHead><TableHead>{copy.role}</TableHead><TableHead>{copy.status}</TableHead><TableHead>{copy.plan}</TableHead><TableHead>{copy.projectsCount}</TableHead><TableHead>{copy.requestsToday}</TableHead><TableHead>{copy.lastSignIn}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length ? (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <Link
                      className="font-medium text-primary hover:underline"
                      href={`/admin/users/${user.id}`}
                    >
                      {user.displayName ?? user.email}
                    </Link>
                    <p className="max-w-56 truncate text-xs text-muted-foreground">{user.email}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">
                      {user.role === "superadmin"
                        ? copy.superadmin
                        : user.role === "admin"
                          ? copy.administrator : copy.user}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {user.accountStatus === "active"
                      ? copy.active
                      : user.accountStatus === "suspended"
                        ? copy.suspended : copy.archived}
                  </TableCell>
                  <TableCell>
                    {user.plan === "alpha" ? copy.alpha : user.plan === "pro" ? copy.pro : copy.free}
                  </TableCell>
                  <TableCell>{user.projectCount}</TableCell>
                  <TableCell>
                    {user.aiRequestsToday}
                    {user.dailyAiLimit ? ` / ${user.dailyAiLimit}` : ""}
                  </TableCell>
                  <TableCell>{formatDate(user.lastSignInAt)}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  {copy.usersNotFound}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href={page > 1 ? url(page - 1) : undefined} />
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href={url(page)} isActive>
              {page}
            </PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationNext href={users.length === 20 ? url(page + 1) : undefined} />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </AdminPage>
  )
}
