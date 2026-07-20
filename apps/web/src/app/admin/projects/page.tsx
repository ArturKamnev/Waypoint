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
import { getMessages } from "@/features/presentation/messages"
import { getCurrentLocale } from "@/i18n/server"

export default async function AdminProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>
}) {
  const [params, locale] = await Promise.all([searchParams, getCurrentLocale()])
  const { admin: copy } = getMessages(locale)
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
      title={copy.projects}
      description={copy.projectsDescription.replace("{count}", String(total))}
    >
      <form className="flex gap-2" aria-label={copy.projectSearch}>
        <label htmlFor="project-search" className="sr-only">
          {copy.projectTitle}
        </label>
        <Input
          id="project-search"
          name="q"
          defaultValue={params.q}
          placeholder={copy.projectTitle}
          className="max-w-sm"
        />
        <Button type="submit">{copy.find}</Button>
      </form>
      <div className="overflow-x-auto border-y border-border/70">
        <Table>
          <TableHeader className="sticky top-0 bg-background">
            <TableRow>
              <TableHead>{copy.projects}</TableHead><TableHead>{copy.status}</TableHead><TableHead>{copy.owner}</TableHead><TableHead>{copy.updated}</TableHead>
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
                  {copy.projectsNotFound}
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
