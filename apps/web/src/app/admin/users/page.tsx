import { Badge } from "@learn2future/ui/components/ui/badge"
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

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; page?: string }>
}) {
  const params = await searchParams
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
      title="Пользователи"
      description={`Всего записей Auth: ${total}. Поиск, фильтрация и пагинация выполняются на сервере.`}
    >
      <form className="flex flex-wrap gap-2">
        <Input
          name="q"
          defaultValue={params.q}
          placeholder="Email, имя или ID"
          className="max-w-sm"
        />
        <select
          name="role"
          defaultValue={params.role}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">Все роли</option>
          <option value="user">Пользователь</option>
          <option value="admin">Администратор</option>
          <option value="superadmin">Суперадминистратор</option>
        </select>
        <select
          name="status"
          defaultValue={params.status}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">Все статусы</option>
          <option value="active">Активен</option>
          <option value="suspended">Заблокирован</option>
          <option value="archived">Архивирован</option>
        </select>
        <button className="rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
          Найти
        </button>
      </form>
      <div className="overflow-x-auto rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Пользователь</TableHead>
              <TableHead>Роль</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead>Тариф</TableHead>
              <TableHead>Проекты</TableHead>
              <TableHead>AI сегодня</TableHead>
              <TableHead>Последний вход</TableHead>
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
                        ? "Суперадминистратор"
                        : user.role === "admin"
                          ? "Администратор"
                          : "Пользователь"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {user.accountStatus === "active"
                      ? "Активен"
                      : user.accountStatus === "suspended"
                        ? "Заблокирован"
                        : "Архивирован"}
                  </TableCell>
                  <TableCell>
                    {user.plan === "alpha" ? "Альфа" : user.plan === "pro" ? "Про" : "Бесплатный"}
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
                  Пользователи не найдены.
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
