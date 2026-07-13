import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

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

import { requireUser } from "@/features/auth/server"
import { ProjectActions } from "@/features/projects/components/project-actions"
import {
  formatProjectDate,
  getProjectDirectionLabel,
  getProjectLevelLabel,
  getProjectStatusLabel,
} from "@/features/projects/project.types"

export const metadata: Metadata = { title: "Проект" }

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("/projects")
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: project } = await getLearningProject(supabase, user.id, id)
  if (!project) notFound()

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-balance text-3xl font-semibold tracking-tight">{project.title}</h1>
            <Badge variant={project.status === "active" ? "default" : "secondary"}>
              {getProjectStatusLabel(project.status)}
            </Badge>
          </div>
          <p className="max-w-2xl whitespace-pre-wrap text-muted-foreground">{project.raw_goal}</p>
        </div>
        <ProjectActions project={project} />
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Направление</CardTitle>
          </CardHeader>
          <CardContent>{getProjectDirectionLabel(project.direction)}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Уровень</CardTitle>
          </CardHeader>
          <CardContent>{getProjectLevelLabel(project.current_level)}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Время обучения</CardTitle>
          </CardHeader>
          <CardContent>
            {project.weekly_hours ?? "Не указано"}
            {project.weekly_hours ? " ч/нед" : ""}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Прогресс</CardTitle>
          </CardHeader>
          <CardContent>{project.progress_percent}%</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Обновлён</CardTitle>
          </CardHeader>
          <CardContent>{formatProjectDate(project.updated_at)}</CardContent>
        </Card>
      </div>
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Следующий шаг</CardTitle>
          <CardDescription>Настроить обучение с AI-наставником</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href={`/projects/${project.id}/setup`}>Настроить обучение с AI-наставником</Link>
          </Button>
        </CardContent>
      </Card>
      <Button asChild variant="outline">
        <Link href={`/projects/${project.id}/roadmap`}>Открыть учебный план</Link>
      </Button>
    </div>
  )
}
