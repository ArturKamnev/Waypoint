import type { Lesson } from "@learn2future/database"
import { lessonOutputSchema, type LessonOutput } from "./lesson.schemas"
export type LessonView = LessonOutput & {
  id: string
  status: "generating" | "ready" | "fallback_ready" | "failed" | "archived"
  generationVersion: number
}
export type LessonActionResult =
  | { status: "ready"; lesson: LessonView; message?: string }
  | { status: "generating"; message: string }
  | { status: "confirmation_required"; message: string }
  | { status: "error"; message: string }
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
