import { describe, expect, it } from "vitest"

import { LessonFallbackFactory } from "../../apps/web/src/features/lessons/lesson-fallback.factory"
import { lessonOutputSchema } from "../../apps/web/src/features/lessons/lesson.schemas"

describe("LessonFallbackFactory", () => {
  it.each(["en", "ru"] as const)("creates a schema-valid %s lesson", (locale) => {
    const fallback = LessonFallbackFactory.create(
      {
        title: "Functions",
        description: "Reusable named blocks of code.",
        learning_outcome: "Use a function for one small repeated task.",
      },
      locale,
    )

    expect(lessonOutputSchema.safeParse(fallback).success).toBe(true)
  })
})
