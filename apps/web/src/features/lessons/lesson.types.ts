import type { Lesson } from "@learn2future/database"
import { lessonOutputSchema, type LessonOutput } from "./lesson.schemas"
export type LessonView = LessonOutput & {
  id: string
  status: "generating" | "ready" | "fallback_ready" | "failed" | "archived"
  generationVersion: number
}

/**
 * Stable server-to-client result codes. Presentation is intentionally kept in
 * the locale dictionary so Server Actions never return a language-specific
 * message.
 */
export type LessonActionCode =
  | "LESSON_NODE_UNAVAILABLE"
  | "LESSON_GENERATING"
  | "LESSON_REGENERATION_REASON_INVALID"
  | "LESSON_NOT_READY"
  | "LESSON_REGENERATION_CONFIRMATION_REQUIRED"
  | "LESSON_REGENERATION_PREPARE_FAILED"
  | "LESSON_DATA_INVALID"
  | "LESSON_FALLBACK_APPLIED"
  | "AI_USER_DAILY_REQUEST_LIMIT"
  | "AI_TIMEOUT"
  | "AI_INVALID_OUTPUT"
  | "AI_DISABLED"
  | "LESSON_GENERATION_FAILED"

export type LessonActionResult =
  | { status: "ready"; lesson: LessonView; code?: LessonActionCode }
  | { status: "generating"; code: LessonActionCode }
  | { status: "confirmation_required"; code: LessonActionCode }
  | { status: "error"; code: LessonActionCode }
export function toLessonView(lesson: Lesson): LessonView | null {
  const parsed = lessonOutputSchema.safeParse(lesson.content)
  return parsed.success
    ? {
        ...parsed.data,
        id: lesson.id,
        status: lesson.status as LessonView["status"],
        generationVersion: lesson.generation_version,
      }
    : null
}
