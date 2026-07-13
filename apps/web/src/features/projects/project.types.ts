import type { LearningProject } from "@learn2future/database"
import type { ProjectDirection, ProjectLevel, ProjectStatus } from "@learn2future/core"

import type { ProjectFormValues } from "./project.schema"

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  draft: "Черновик",
  interview: "Интервью",
  roadmap_review: "Проверка roadmap",
  active: "Активный",
  paused: "На паузе",
  completed: "Завершён",
  archived: "В архиве",
}

export const PROJECT_DIRECTION_LABELS: Record<ProjectDirection, string> = {
  undecided: "Определить позже",
  python: "Python",
  python_backend: "Python Backend",
  web_development: "Web-разработка",
}

export const PROJECT_LEVEL_LABELS: Record<ProjectLevel, string> = {
  beginner: "Начинаю с нуля",
  foundations: "Знаю основы",
  small_projects: "Делал небольшие проекты",
}

export function getProjectStatusLabel(status: string) {
  return PROJECT_STATUS_LABELS[status as ProjectStatus] ?? status
}

export function getProjectDirectionLabel(direction: string | null) {
  return direction
    ? (PROJECT_DIRECTION_LABELS[direction as ProjectDirection] ?? direction)
    : "Не указано"
}

export function getProjectLevelLabel(level: string | null) {
  return level ? (PROJECT_LEVEL_LABELS[level as ProjectLevel] ?? level) : "Не указано"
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

export function formatProjectDate(value: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}
