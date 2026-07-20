import type { Locale } from "./locale"

/** User-facing labels for persisted states. Never expose database enums directly. */
export const AI_DISCLAIMER_COPY = "ИИ может ошибаться. Проверяйте важную информацию."

export const STATUS_LABELS: Record<string, string> = {
  draft: "Черновик",
  pending: "Ожидает",
  interview: "Уточнение цели",
  roadmap_review: "Проверка плана",
  generating: "Подготавливается",
  ready: "Готово",
  fallback_ready: "Подготовлен базовый вариант",
  failed: "Не удалось подготовить",
  accepted: "Подтверждён",
  available: "Доступно",
  locked: "Пока закрыто",
  in_progress: "В процессе",
  active: "В процессе",
  paused: "На паузе",
  completed: "Завершено",
  passed: "Пройдено",
  retry: "Нужна повторная попытка",
  needs_revision: "Требуется доработка",
  submitted: "Ответ отправлен",
  evaluating: "Проверяем ответ",
  evaluated: "Проверено",
  evaluation_failed: "Проверка временно недоступна",
  archived: "В архиве",
  review: "На проверке",
}

export const TAG_LABELS: Record<string, string> = {
  foundation: "Основы",
  theory: "Теория",
  practice: "Практика",
  project: "Проект",
  checkpoint: "Проверка знаний",
  beginner: "Начальный уровень",
  intermediate: "Средний уровень",
  advanced: "Продвинутый уровень",
  required: "Обязательное",
  optional: "Дополнительное",
}

const STATUS_LABELS_EN: Record<string, string> = {
  draft: "Draft",
  pending: "Pending",
  interview: "Clarifying goal",
  roadmap_review: "Reviewing route",
  generating: "Preparing",
  ready: "Ready",
  fallback_ready: "Basic version ready",
  failed: "Couldn't prepare",
  accepted: "Confirmed",
  available: "Available",
  locked: "Locked for now",
  in_progress: "In progress",
  active: "In progress",
  paused: "Paused",
  completed: "Completed",
  passed: "Passed",
  retry: "Try again",
  needs_revision: "Needs revision",
  submitted: "Answer submitted",
  evaluating: "Checking your answer",
  evaluated: "Checked",
  evaluation_failed: "Checking is temporarily unavailable",
  archived: "Archived",
  review: "In review",
}

const TAG_LABELS_EN: Record<string, string> = {
  foundation: "Foundation",
  theory: "Theory",
  practice: "Practice",
  project: "Project",
  checkpoint: "Knowledge check",
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  required: "Required",
  optional: "Optional",
}

const TECHNOLOGY_NAMES = new Set([
  "Python",
  "Django",
  "FastAPI",
  "PostgreSQL",
  "JavaScript",
  "TypeScript",
  "React",
])

export function getStatusLabel(status: string | null | undefined, locale: Locale = "ru") {
  const labels = locale === "en" ? STATUS_LABELS_EN : STATUS_LABELS
  return status
    ? (labels[status] ?? (locale === "en" ? "Updating" : "Обновляется"))
    : locale === "en"
      ? "Not specified"
      : "Не указано"
}

export function getTagLabel(tag: string | null | undefined, locale: Locale = "ru") {
  if (!tag) return locale === "en" ? "Topic" : "Тема"
  if (TECHNOLOGY_NAMES.has(tag)) return tag
  const labels = locale === "en" ? TAG_LABELS_EN : TAG_LABELS
  return labels[tag.toLowerCase()] ?? (locale === "en" ? "Topic" : "Тема")
}
