import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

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
    <div className="mx-auto w-full max-w-[64rem] space-y-11 py-4 sm:space-y-12 sm:py-6">
      <section>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-[2rem]">
              Здравствуйте, {name}
            </h1>
            <p className="text-pretty text-base leading-7 text-muted-foreground">
              {activeProject
                ? "Продолжайте с ближайшего шага — ваш маршрут и прогресс всегда под рукой."
                : "Выберите учебную цель, а Waypoint поможет выстроить последовательный маршрут."}
            </p>
          </div>
          {activeProject ? (
            <Button asChild className="min-h-10 shrink-0">
              <Link href={`/projects/${activeProject.id}`}>
                Продолжить обучение <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          ) : null}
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
          <div>
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="how-it-works-title" className="pt-1">
        <h2 id="how-it-works-title" className="text-lg font-semibold tracking-tight">
          Как устроено обучение
        </h2>
        <ol className="mt-4 grid gap-4 text-sm sm:grid-cols-3 sm:gap-6">
          {[
            ["1", "Определите цель", "Расскажите, чему хотите научиться."],
            ["2", "Получите маршрут", "Наставник поможет уточнить следующий шаг."],
            ["3", "Проходите этапы", "Новые темы открываются после практики."],
          ].map(([number, title, description]) => (
            <li key={number} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                {number}
              </span>
              <span>
                <span className="block font-medium">{title}</span>
                <span className="mt-1 block leading-5 text-muted-foreground">{description}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
