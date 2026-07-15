import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, BookOpenCheck, Plus } from "lucide-react"

import { listActiveLearningProjects } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"
import { Button } from "@learn2future/ui/components/ui/button"

import { getCurrentUserProfile, requireUser } from "@/features/auth/server"
import { EmptyProjects } from "@/features/projects/components/empty-projects"
import { ProjectCard } from "@/features/projects/components/project-card"

export const metadata: Metadata = { title: "Главная" }

export default async function DashboardPage() {
  const user = await requireUser("/dashboard")
  const supabase = await createServerSupabaseClient()
  const [profile, { data: projects, error }] = await Promise.all([
    getCurrentUserProfile(),
    listActiveLearningProjects(supabase, user.id),
  ])
  const name = profile?.displayName ?? "Пользователь"
  const activeProject = projects?.[0]

  return (
    <div className="space-y-12">
      <section className="border-b border-border/70 pb-9">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="text-sm text-muted-foreground">Главная</p>
            <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-[2rem]">
              Здравствуйте, {name}
            </h1>
            <p className="text-pretty text-base leading-7 text-muted-foreground">
              {activeProject
                ? "Продолжайте с ближайшего шага — ваш маршрут и прогресс всегда под рукой."
                : "Начните с учебной цели. Мы поможем превратить её в понятный маршрут."}
            </p>
          </div>
          <Button asChild className="min-h-11 shrink-0">
            <Link href={activeProject ? `/projects/${activeProject.id}` : "/projects/new"}>
              {activeProject ? (
                <>
                  Продолжить обучение <ArrowRight aria-hidden="true" />
                </>
              ) : (
                <>
                  <Plus aria-hidden="true" /> Создать направление
                </>
              )}
            </Link>
          </Button>
        </div>
      </section>

      {error ? (
        <p
          className="border-l-2 border-destructive bg-destructive/5 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          Не удалось загрузить данные. Обновите страницу или попробуйте позже.
        </p>
      ) : null}

      <section className="space-y-4" aria-labelledby="learning-title">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Ваш путь</p>
            <h2 id="learning-title" className="mt-1 text-2xl font-semibold tracking-tight">
              Моё обучение
            </h2>
          </div>
          {projects?.length ? (
            <Button asChild variant="ghost">
              <Link href="/projects">
                Все направления <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          ) : null}
        </div>
        {error || !projects?.length ? (
          <EmptyProjects activeOnly />
        ) : (
          <div className="border-t border-border/70">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-border/70 pt-7">
        <div className="flex gap-4">
          <BookOpenCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h2 className="font-semibold">Как устроено обучение</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
              Вы определяете цель, отвечаете на несколько вопросов и подтверждаете маршрут. Новые
              темы открываются последовательно по мере практики.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
