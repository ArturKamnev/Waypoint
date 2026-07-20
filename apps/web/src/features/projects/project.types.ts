import type { LearningProject } from "@learn2future/database"
import type { ProjectDirection, ProjectLevel, ProjectStatus } from "@learn2future/core"
import type { Locale } from "@/i18n"
import { getLearnerMessages } from "@/i18n/learner"

import { getStatusLabel } from "@/features/presentation/vocabulary"

import type { ProjectFormValues } from "./project.schema"

export const PROJECT_STATUSES = ["draft", "interview", "roadmap_review", "active", "paused", "completed", "archived"] as const satisfies readonly ProjectStatus[]
export const PROJECT_DIRECTIONS = ["undecided", "python", "python_backend", "web_development"] as const satisfies readonly ProjectDirection[]
export const PROJECT_LEVELS = ["beginner", "foundations", "small_projects"] as const satisfies readonly ProjectLevel[]

export function getProjectStatusLabel(status: string, locale: Locale = "ru") {
  return getStatusLabel(status, locale)
}

export function getProjectDirectionLabel(direction: string | null, locale: Locale = "ru") {
  const copy = getLearnerMessages(locale).project
  if (!direction) return copy.unavailable
  if (direction === "web_development") return copy.directionWeb
  if (direction === "undecided") return copy.directionUndecided
  return direction
}

export function getProjectLevelLabel(level: string | null, locale: Locale = "ru") {
  const copy = getLearnerMessages(locale).project
  if (!level) return copy.unavailable
  if (level === "beginner") return copy.levelBeginner
  if (level === "foundations") return copy.levelFoundations
  if (level === "small_projects") return copy.levelSmallProjects
  return level
}

export function projectToFormValues(project: LearningProject): ProjectFormValues {
  return {
    title: project.title,
    rawGoal: project.raw_goal,
    direction: (project.direction ?? "undecided") as ProjectDirection,
    currentLevel: (project.current_level ?? "beginner") as ProjectLevel,
    weeklyHours: project.weekly_hours ?? 3,
  }
}

export function formatProjectDate(value: string, locale: Locale = "ru") {
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}
