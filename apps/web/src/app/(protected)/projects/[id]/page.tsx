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
import { getProjectNextAction } from "@/features/projects/next-action"
import {
  formatProjectDate,
  getProjectDirectionLabel,
  getProjectLevelLabel,
  getProjectStatusLabel,
} from "@/features/projects/project.types"
import { getCurrentLocale } from "@/i18n/server"
import { getLearnerMessages } from "@/i18n/learner"
import { formatDuration } from "@/i18n"

export const metadata: Metadata = { title: "Learning direction" }

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("/projects")
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: project } = await getLearningProject(supabase, user.id, id)
  if (!project) notFound()
  const locale = await getCurrentLocale()
  const copy = getLearnerMessages(locale).project

  const nextAction = await getProjectNextAction(project.id, user.id)

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-balance text-3xl font-semibold tracking-tight">{project.title}</h1>
            <Badge variant={project.status === "active" ? "default" : "secondary"}>
              {getProjectStatusLabel(project.status, locale)}
            </Badge>
          </div>
          <p className="whitespace-pre-wrap text-base leading-7 text-muted-foreground">
            {project.raw_goal}
          </p>
        </div>
        <ProjectActions project={project} locale={locale} />
      </section>

      <section
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        aria-label={copy.direction}
      >
        <InfoCard
          icon={Target}
          label={copy.direction}
          value={getProjectDirectionLabel(project.direction, locale)}
        />
        <InfoCard
          icon={BookOpenCheck}
          label={copy.level}
          value={getProjectLevelLabel(project.current_level, locale)}
        />
        <InfoCard
          icon={Clock3}
          label={copy.weeklyHours}
          value={project.weekly_hours ? formatDuration(project.weekly_hours * 3600, locale) : copy.unavailable}
        />
        <InfoCard label={copy.updated} value={formatProjectDate(project.updated_at, locale)} />
      </section>

      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Ваш прогресс</CardTitle>
          <CardDescription>
            {nextAction?.description ?? "Продолжайте обучение в удобном темпе."}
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
          <CardTitle>Продолжите обучение</CardTitle>
          <CardDescription>
            {nextAction?.description ?? "Откройте направление, чтобы продолжить."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {nextAction?.available ? <Button asChild><Link href={nextAction.url}>{nextAction.label}<ArrowRight className="size-4" aria-hidden="true" /></Link></Button> : <Button disabled>{nextAction?.label ?? "Подготавливаем"}</Button>}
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
