import type { Metadata } from "next"
import Link from "next/link"
import { Plus } from "lucide-react"

import { getProfile, listActiveLearningProjects } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"
import { Button } from "@learn2future/ui/components/ui/button"

import { requireUser } from "@/features/auth/server"
import { EmptyProjects } from "@/features/projects/components/empty-projects"
import { ProjectCard } from "@/features/projects/components/project-card"

export const metadata: Metadata = { title: "Главная" }

export default async function DashboardPage() {
  const user = await requireUser("/dashboard")
  const supabase = await createServerSupabaseClient()
  const [{ data: profile }, { data: projects, error }] = await Promise.all([
    getProfile(supabase, user.id),
    listActiveLearningProjects(supabase, user.id),
  ])
  const name = profile?.display_name ?? user.email?.split("@")[0] ?? "Пользователь"

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Главная</p>
          <h1 className="text-balance text-3xl font-semibold tracking-tight">
            Здравствуйте, {name}
          </h1>
          <p className="max-w-xl text-pretty text-muted-foreground">
            Здесь появятся только реальные активные проекты и следующий шаг обучения.
          </p>
        </div>
        <Button asChild>
          <Link href="/projects/new">
            <Plus />
            Создать проект
          </Link>
        </Button>
      </section>
      <section className="space-y-4" aria-labelledby="active-projects-title">
        <h2 id="active-projects-title" className="text-xl font-semibold">
          Активные проекты
        </h2>
        {error || !projects?.length ? (
          <EmptyProjects activeOnly />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
