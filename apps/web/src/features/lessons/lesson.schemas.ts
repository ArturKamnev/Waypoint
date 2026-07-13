import { z } from "zod"

const text = (min: number, max: number) => z.string().trim().min(min).max(max)
export const lessonSectionSchema = z
  .object({ heading: text(2, 180), content: text(30, 3500) })
  .strict()
export const lessonExampleSchema = z
  .object({
    title: text(2, 180),
    description: text(10, 1000),
    code: z.string().trim().max(5000).nullable(),
    language: z.string().trim().max(64).nullable(),
  })
  .strict()
export const knowledgeCheckSchema = z
  .object({
    id: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_-]+$/)
      .max(80),
    question: text(10, 600),
    type: z.enum(["single_choice", "multiple_choice", "free_text"]),
    options: z.array(text(1, 240)).min(2).max(6).nullable(),
    expectedConcepts: z.array(text(2, 180)).min(1).max(5),
  })
  .strict()
  .superRefine((question, context) => {
    if (question.type === "free_text" && question.options !== null)
      context.addIssue({ code: "custom", message: "Free-text questions cannot have options." })
    if (question.type !== "free_text" && question.options === null)
      context.addIssue({ code: "custom", message: "Choice questions require options." })
  })
export const lessonOutputSchema = z
  .object({
    title: text(2, 180),
    introduction: text(30, 1800),
    learningObjectives: z.array(text(5, 250)).min(2).max(6),
    sections: z.array(lessonSectionSchema).min(2).max(8),
    examples: z.array(lessonExampleSchema).max(4),
    commonMistakes: z.array(text(10, 600)).min(1).max(6),
    knowledgeCheck: z.array(knowledgeCheckSchema).min(2).max(5),
    summary: text(30, 1400),
  })
  .strict()
  .superRefine((lesson, context) => {
    const total =
      lesson.introduction.length +
      lesson.summary.length +
      lesson.sections.reduce((sum, section) => sum + section.content.length, 0)
    if (total > 14000) context.addIssue({ code: "custom", message: "Lesson body is too long." })
    const ids = new Set<string>()
    for (const question of lesson.knowledgeCheck) {
      if (ids.has(question.id))
        context.addIssue({ code: "custom", message: "Knowledge-check IDs must be unique." })
      ids.add(question.id)
    }
  })
export const lessonNodeIdSchema = z.uuid("Некорректный идентификатор темы.")
export const lessonRegenerationReasonSchema = z.enum([
  "too_difficult",
  "too_easy",
  "unclear",
  "incorrect",
  "different_example",
])
export type LessonOutput = z.output<typeof lessonOutputSchema>
export type LessonRegenerationReason = z.output<typeof lessonRegenerationReasonSchema>
