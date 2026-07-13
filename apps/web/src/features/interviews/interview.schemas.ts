import { PROJECT_DIRECTIONS, PROJECT_LEVELS } from "@learn2future/core"
import { z } from "zod"

export const INTERVIEW_PROMPT_VERSION = "project-setup-v1"

export const interviewQuestionTypeSchema = z.enum([
  "text",
  "number",
  "single_choice",
  "multiple_choice",
  "select",
])

export const interviewQuestionSchema = z
  .object({
    id: z.string().trim().min(1).max(80),
    text: z.string().trim().min(10).max(500),
    type: interviewQuestionTypeSchema,
    required: z.boolean(),
    options: z.array(z.string().trim().min(1).max(160)).min(2).max(8).nullable(),
  })
  .strict()
  .superRefine((question, context) => {
    const needsOptions = ["single_choice", "multiple_choice", "select"].includes(question.type)
    if (needsOptions && question.options === null) {
      context.addIssue({ code: "custom", path: ["options"], message: "Варианты обязательны." })
    }
    if (!needsOptions && question.options !== null) {
      context.addIssue({ code: "custom", path: ["options"], message: "Варианты не нужны." })
    }
  })

export const goalValidationOutputSchema = z
  .object({
    isValid: z.boolean(),
    normalizedGoal: z.string().trim().min(10).max(1000),
    detectedDirection: z.enum(PROJECT_DIRECTIONS),
    clarification: z.string().trim().min(1).max(500).nullable(),
    warnings: z.array(z.string().trim().min(1).max(300)).max(5),
    questions: z.array(interviewQuestionSchema).max(5),
  })
  .strict()
  .superRefine((result, context) => {
    if (result.isValid && (result.questions.length < 3 || result.questions.length > 5)) {
      context.addIssue({
        code: "custom",
        path: ["questions"],
        message: "Для корректной цели нужно от трёх до пяти вопросов.",
      })
    }
    if (!result.isValid && result.questions.length > 0) {
      context.addIssue({
        code: "custom",
        path: ["questions"],
        message: "Для некорректной цели вопросы не создаются.",
      })
    }
  })

export const learningProfileOutputSchema = z
  .object({
    goal: z.string().trim().min(10).max(1000),
    direction: z.enum(PROJECT_DIRECTIONS),
    currentLevel: z.enum(PROJECT_LEVELS),
    targetOutcome: z.string().trim().min(10).max(500),
    weeklyHours: z.number().int().min(1).max(80),
    preferredFormat: z.enum(["text", "video", "interactive", "mixed"]),
    knownTopics: z.array(z.string().trim().min(1).max(160)).max(30),
    missingPrerequisites: z.array(z.string().trim().min(1).max(160)).max(30),
    constraints: z.array(z.string().trim().min(1).max(300)).max(20),
    summary: z.string().trim().min(20).max(1500),
  })
  .strict()

export const interviewAnswersSchema = z.record(
  z.string().trim().min(1).max(80),
  z.union([z.string().trim().max(2_000), z.array(z.string().trim().min(1).max(160)).min(1).max(8)]),
)

export type GoalValidationOutput = z.output<typeof goalValidationOutputSchema>
export type InterviewQuestion = z.output<typeof interviewQuestionSchema>
export type LearningProfileOutput = z.output<typeof learningProfileOutputSchema>
export type InterviewAnswers = z.output<typeof interviewAnswersSchema>

export function validateInterviewAnswers(
  questions: readonly InterviewQuestion[],
  answers: unknown,
  options: { requireAll?: boolean } = {},
) {
  const parsed = interviewAnswersSchema.safeParse(answers)
  if (!parsed.success) return { success: false as const, message: "Проверьте ответы на вопросы." }

  const questionById = new Map(questions.map((question) => [question.id, question]))
  for (const [questionId, value] of Object.entries(parsed.data)) {
    const question = questionById.get(questionId)
    if (!question) return { success: false as const, message: "Найден неизвестный вопрос." }
    if (question.options && !isAllowedOptionAnswer(question, value)) {
      return { success: false as const, message: "Выберите вариант из предложенного списка." }
    }
  }

  if (options.requireAll === false) return { success: true as const, data: parsed.data }

  for (const question of questions) {
    if (!question.required) continue
    const value = parsed.data[question.id]
    if (value === undefined || (typeof value === "string" && value.trim().length === 0)) {
      return { success: false as const, message: "Ответьте на обязательный вопрос." }
    }
  }

  return { success: true as const, data: parsed.data }
}

function isAllowedOptionAnswer(question: InterviewQuestion, value: string | string[]) {
  if (!question.options) return true
  const selected = typeof value === "string" ? [value] : value
  return selected.every((option) => question.options?.includes(option) ?? false)
}
