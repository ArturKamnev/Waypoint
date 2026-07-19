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

const TECHNOLOGY_NAMES = new Set([
  "Python",
  "Django",
  "FastAPI",
  "PostgreSQL",
  "JavaScript",
  "TypeScript",
  "React",
])

export function getStatusLabel(status: string | null | undefined) {
  return status ? (STATUS_LABELS[status] ?? "Обновляется") : "Не указано"
}

export function getTagLabel(tag: string | null | undefined) {
  if (!tag) return "Тема"
  if (TECHNOLOGY_NAMES.has(tag)) return tag
  return TAG_LABELS[tag.toLowerCase()] ?? "Тема"
}
