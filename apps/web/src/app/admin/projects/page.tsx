import { Input } from "@learn2future/ui/components/ui/input"
import { Button } from "@learn2future/ui/components/ui/button"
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
import { getStatusLabel } from "@/features/presentation/vocabulary"
import { listAdminProjects } from "@/features/admin/repository"

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>
}) {
  const params = await searchParams
  const page = Math.max(1, Number(params.page ?? "1") || 1)
  const { projects, total } = await listAdminProjects({
    ...(params.q ? { query: params.q } : {}),
    page,
    pageSize: 20,
  })
  const href = (next: number) =>
    `/admin/projects?${new URLSearchParams({ ...(params.q ? { q: params.q } : {}), page: String(next) })}`
  return (
    <AdminPage
      title="Учебные проекты"
      description={`Найдено: ${total}. Данные загружаются постранично.`}
    >
      <form className="flex gap-2" aria-label="Поиск направлений">
        <label htmlFor="project-search" className="sr-only">
          Название направления
        </label>
        <Input
          id="project-search"
          name="q"
          defaultValue={params.q}
          placeholder="Название проекта"
          className="max-w-sm"
        />
        <Button type="submit">Найти</Button>
      </form>
      <div className="overflow-x-auto border-y border-border/70">
        <Table>
          <TableHeader className="sticky top-0 bg-background">
            <TableRow>
              <TableHead>Проект</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead>Владелец</TableHead>
              <TableHead>Обновлён</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.length ? (
              projects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell>
                    <Link
                      href={`/admin/projects/${project.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {project.title}
                    </Link>
                    <p className="max-w-96 truncate text-xs text-muted-foreground">
                      {project.raw_goal}
                    </p>
                  </TableCell>
                  <TableCell>{getStatusLabel(project.status)}</TableCell>
                  <TableCell className="font-mono text-xs">{project.user_id}</TableCell>
                  <TableCell>{formatDate(project.updated_at)}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                  Проекты не найдены.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious href={page > 1 ? href(page - 1) : undefined} />
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href={href(page)} isActive>
              {page}
            </PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationNext href={projects.length === 20 ? href(page + 1) : undefined} />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </AdminPage>
  )
}
