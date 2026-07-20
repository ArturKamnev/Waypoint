import Link from "next/link"
import { ArrowRight, Clock3 } from "lucide-react"

import type { LearningProject } from "@learn2future/database"
import { Button } from "@learn2future/ui/components/ui/button"
import { Progress } from "@learn2future/ui/components/ui/progress"

import type { Locale } from "@/features/presentation/locale"
import { getMessages } from "@/features/presentation/messages"
import { formatProjectDate, getProjectDirectionLabel, getProjectStatusLabel } from "../project.types"
import { ProjectActions } from "./project-actions"

export function ProjectCard({ project, locale }: { project: LearningProject; locale: Locale }) {
  const shortGoal = project.raw_goal.length > 150 ? `${project.raw_goal.slice(0, 150)}…` : project.raw_goal
  const inProgress = project.status === "active"
  const copy = getMessages(locale).projects
  return (
    <article className="group border-b border-border/70 py-5 first:pt-0 last:border-b-0 last:pb-0">
      <div className="flex items-start gap-3 sm:gap-5"><div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><h3 className="text-base font-medium tracking-tight"><Link className="rounded-sm hover:underline focus-visible:ring-2 focus-visible:ring-ring" href={`/projects/${project.id}`}>{project.title}</Link></h3><span className="text-sm text-muted-foreground">{getProjectStatusLabel(project.status, locale)}</span></div>
        <p className="mt-1 text-sm text-muted-foreground">{getProjectDirectionLabel(project.direction, locale)}</p>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{shortGoal}</p>
        <div className="mt-4 flex max-w-md items-center gap-3"><Progress value={project.progress_percent} className="h-1.5" aria-label={`${copy.progress}: ${project.progress_percent}%`} /><span className="shrink-0 text-xs tabular-nums text-muted-foreground">{project.progress_percent}%</span></div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Clock3 className="size-3.5" aria-hidden="true" /> {copy.updated} {formatProjectDate(project.updated_at, locale)}</p>
      </div><div className="flex shrink-0 items-center gap-1"><Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link href={`/projects/${project.id}`}>{inProgress ? copy.continue : copy.open}<ArrowRight aria-hidden="true" /></Link></Button><ProjectActions project={project} locale={locale} /></div></div>
    </article>
  )
}
