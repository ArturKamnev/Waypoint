import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, BookOpenCheck, Clock3, Target } from "lucide-react"

import { getLearningProject } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"
import { Badge } from "@learn2future/ui/components/ui/badge"
import { Button } from "@learn2future/ui/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"
import { Progress } from "@learn2future/ui/components/ui/progress"

import { requireUser } from "@/features/auth/server"
import { ProjectActions } from "@/features/projects/components/project-actions"
import {
  formatProjectDate,
  getProjectDirectionLabel,
  getProjectLevelLabel,
  getProjectStatusLabel,
} from "@/features/projects/project.types"

export const metadata: Metadata = { title: "Направление обучения" }

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("/projects")
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: project } = await getLearningProject(supabase, user.id, id)
  if (!project) notFound()

  const hasProgress = project.progress_percent > 0

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-balance text-3xl font-semibold tracking-tight">{project.title}</h1>
            <Badge variant={project.status === "active" ? "default" : "secondary"}>
              {getProjectStatusLabel(project.status)}
            </Badge>
          </div>
          <p className="whitespace-pre-wrap text-base leading-7 text-muted-foreground">
            {project.raw_goal}
          </p>
        </div>
        <ProjectActions project={project} />
      </section>

      <section
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        aria-label="Сведения о направлении"
      >
        <InfoCard
          icon={Target}
          label="Направление"
          value={getProjectDirectionLabel(project.direction)}
        />
        <InfoCard
          icon={BookOpenCheck}
          label="Уровень"
          value={getProjectLevelLabel(project.current_level)}
        />
        <InfoCard
          icon={Clock3}
          label="Время на обучение"
          value={project.weekly_hours ? `${project.weekly_hours} ч в неделю` : "Не указано"}
        />
        <InfoCard label="Обновлено" value={formatProjectDate(project.updated_at)} />
      </section>

      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Ваш прогресс</CardTitle>
          <CardDescription>
            {hasProgress
              ? "Продолжайте движение по учебному маршруту в удобном темпе."
              : "Начните с короткой настройки — это поможет подобрать учебный маршрут."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Пройдено</span>
            <span className="font-medium">{project.progress_percent}%</span>
          </div>
          <Progress
            value={project.progress_percent}
            aria-label={`Прогресс: ${project.progress_percent}%`}
          />
        </CardContent>
      </Card>

      <Card className="max-w-3xl border-primary/20 bg-primary/[0.03]">
        <CardHeader>
          <CardTitle>{hasProgress ? "Продолжайте обучение" : "Следующий шаг"}</CardTitle>
          <CardDescription>
            {hasProgress
              ? "Откройте учебный маршрут, чтобы выбрать доступную тему."
              : "Уточните цель, уровень и удобный формат обучения."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link
              href={
                hasProgress ? `/projects/${project.id}/roadmap` : `/projects/${project.id}/setup`
              }
            >
              {hasProgress ? "Открыть учебный маршрут" : "Настроить обучение"}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function InfoCard({
  icon: Icon,
  label,
  value,
}: {
  icon?: typeof Target
  label: string
  value: string
}) {
  return (
    <Card>
      <CardHeader className="space-y-2 pb-3">
        <div className="flex items-center gap-2 text-muted-foreground">
          {Icon ? <Icon className="size-4" aria-hidden="true" /> : null}
          <CardTitle className="text-sm font-medium">{label}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="text-sm font-medium">{value}</CardContent>
    </Card>
  )
}
