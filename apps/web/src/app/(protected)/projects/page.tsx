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

export const metadata: Metadata = { title: "Моё обучение" }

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
    <div className="space-y-7">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-balance text-3xl font-semibold tracking-tight">
            Направления обучения
          </h1>
          <p className="max-w-2xl text-pretty leading-6 text-muted-foreground">
            Здесь собраны ваши цели, учебные маршруты и следующие шаги.
          </p>
        </div>
        <Button asChild className="min-h-11">
          <Link href="/projects/new">
            <Plus aria-hidden="true" /> Создать направление
          </Link>
        </Button>
      </section>
      <ProjectFilters initialQuery={query} initialStatus={selectedStatus} />
      {error ? (
        <p
          className="border-l-2 border-destructive bg-destructive/5 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          Не удалось загрузить направления. Попробуйте ещё раз позже.
        </p>
      ) : !projects?.length ? (
        <EmptyProjects />
      ) : (
        <div className="border-t border-border/70">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  )
}
