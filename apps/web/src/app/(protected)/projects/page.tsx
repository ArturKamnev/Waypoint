import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"

import { listLearningProjects } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"
import { Button } from "@learn2future/ui/components/ui/button"

import { requireUser } from "@/features/auth/server"
import { EmptyProjects } from "@/features/projects/components/empty-projects"
import { ProjectCard } from "@/features/projects/components/project-card"
import { ProjectFilters } from "@/features/projects/components/project-filters"
import { projectStatusSchema } from "@/features/projects/project.schema"

export const metadata: Metadata = { title: "Проекты" }

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>
}) {
  const user = await requireUser("/projects")
  const { q, status } = await searchParams
  const parsedStatus = projectStatusSchema.safeParse(status)
  const selectedStatus = parsedStatus.success ? parsedStatus.data : "all"
  const query = q?.trim() ?? ""
  const supabase = await createServerSupabaseClient()
  const { data: projects, error } = await listLearningProjects(supabase, user.id, {
    query,
    status: selectedStatus,
    includeArchived: selectedStatus === "archived",
  })

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Ваше обучение</p>
          <h1 className="text-3xl font-semibold tracking-tight">Проекты</h1>
        </div>
        <Button asChild>
          <Link href="/projects/new">
            <Plus />
            Создать проект
          </Link>
        </Button>
      </section>
      <ProjectFilters initialQuery={query} initialStatus={selectedStatus} />
      {error ? (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          Не удалось загрузить проекты. Повторите попытку позже.
        </p>
      ) : !projects?.length ? (
        <EmptyProjects />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  )
}
