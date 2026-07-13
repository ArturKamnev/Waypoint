import Link from "next/link"

import type { LearningProject } from "@learn2future/database"
import { Badge } from "@learn2future/ui/components/ui/badge"
import { Button } from "@learn2future/ui/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"

import {
  formatProjectDate,
  getProjectDirectionLabel,
  getProjectStatusLabel,
} from "../project.types"

export function ProjectCard({ project }: { project: LearningProject }) {
  const shortGoal =
    project.raw_goal.length > 150 ? `${project.raw_goal.slice(0, 150)}…` : project.raw_goal

  return (
    <Card className="flex h-full flex-col shadow-sm">
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="text-lg leading-6">
            <Link className="hover:underline" href={`/projects/${project.id}`}>
              {project.title}
            </Link>
          </CardTitle>
          <Badge variant={project.status === "active" ? "default" : "secondary"}>
            {getProjectStatusLabel(project.status)}
          </Badge>
        </div>
        <p className="text-sm leading-6 text-muted-foreground">{shortGoal}</p>
      </CardHeader>
      <CardContent className="space-y-1 text-sm text-muted-foreground">
        <p>{getProjectDirectionLabel(project.direction)}</p>
        <p>Обновлён {formatProjectDate(project.updated_at)}</p>
        <p>Прогресс: {project.progress_percent}%</p>
      </CardContent>
      <CardFooter className="mt-auto">
        <Button asChild size="sm">
          <Link href={`/projects/${project.id}`}>Продолжить</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
