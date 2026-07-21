import { z } from "zod"

const text = (min: number, max: number) => z.string().trim().min(min).max(max)

export const practiceTaskTypes = [
  "short_answer",
  "long_answer",
  "multiple_choice",
  "classification",
  "case_analysis",
  "code_solution",
  "code_review",
  "debugging",
  "step_by_step_solution",
  "project_submission",
  "reflection",
] as const
export const submissionTypes = [
  "text",
  "code",
  "structured_answers",
  "multiple_choice",
  "file",
  "link",
  "text_with_code",
] as const
export const evaluationStrategies = [
  "ai_only",
  "objective_check",
  "ai_with_objective_check",
  "ai_with_code_execution",
  "ai_with_file_analysis",
  "ai_with_secondary_review",
] as const

const rubricCriterionSchema = z
  .object({
    id: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9_-]+$/)
      .max(80),
    name: text(2, 120),
    description: text(10, 500),
    weight: z.number().int().min(1).max(100),
    required: z.boolean(),
    evidenceExpected: z.array(text(2, 240)).min(1).max(5),
  })
  .strict()

const objectiveEvaluationConfigSchema = z
  .object({
    mode: z.enum(["multiple_choice", "classification", "structured", "exact"]),
    expectedAnswers: z.record(
      z.string().min(1).max(120),
      z.union([z.string().min(1).max(4000), z.array(z.string().min(1).max(4000)).min(1).max(20)]),
    ),
    allowPartialMatch: z.boolean(),
  })
  .strict()

export const practiceRubricSchema = z
  .object({
    criteria: z.array(rubricCriterionSchema).min(2).max(6),
    passingScore: z.number().int().min(50).max(100),
  })
  .strict()
  .superRefine((rubric, context) => {
    if (rubric.criteria.reduce((sum, criterion) => sum + criterion.weight, 0) !== 100)
      context.addIssue({ code: "custom", path: ["criteria"], message: "Rubric weights must total 100." })
    const ids = new Set<string>()
    for (const criterion of rubric.criteria) {
      if (ids.has(criterion.id))
        context.addIssue({ code: "custom", path: ["criteria", "id"], message: "Rubric criterion IDs must be unique." })
      ids.add(criterion.id)
    }
    if (!rubric.criteria.some((criterion) => criterion.required))
      context.addIssue({ code: "custom", path: ["criteria"], message: "At least one rubric criterion must be required." })
  })

export const practiceTaskOutputSchema = z
  .object({
    title: text(2, 180),
    description: text(20, 1600),
    taskType: z.enum(practiceTaskTypes),
    submissionTypes: z.array(z.enum(submissionTypes)).min(1).max(3),
    evaluationStrategy: z.enum(evaluationStrategies),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]),
    instructions: text(30, 6000),
    requirements: z.array(text(5, 400)).min(2).max(10),
    starterContent: z.string().trim().max(6000).nullable(),
    examples: z.array(text(5, 800)).max(4),
    rubric: practiceRubricSchema,
    toolRequirements: z.array(text(2, 180)).max(6),
    objectiveConfig: objectiveEvaluationConfigSchema.nullable().optional().default(null),
  })
  .strict()
  .superRefine((task, context) => {
    if (new Set(task.submissionTypes).size !== task.submissionTypes.length)
      context.addIssue({ code: "custom", message: "Submission types must be unique." })
    if (task.taskType.startsWith("code_") || task.taskType === "debugging") {
      if (!task.submissionTypes.some((type) => type === "code" || type === "text_with_code"))
        context.addIssue({ code: "custom", message: "Code tasks need a code submission type." })
    }
  })

/**
 * Luna transport contract: only learner-facing practice content. Server code owns every
 * persistence field, criterion ID, null value, and evaluation implementation detail.
 */
export const practiceGenerationOutputSchema = z
  .object({
    type: z.enum(practiceTaskTypes),
    instruction: text(30, 6000),
    expectedAnswerFormat: z.enum(["text", "code", "text_with_code"]),
    rubricCriteria: z
      .array(
        z
          .object({
            criterion: text(2, 120),
            description: text(10, 500),
            evidence: text(2, 240),
            weight: z.number().int().min(1).max(100),
            required: z.boolean(),
          })
          .strict(),
      )
      .min(2)
      .max(6),
    passingScore: z.number().int().min(50).max(100),
  })
  .strict()
  .superRefine((task, context) => {
    if (task.rubricCriteria.reduce((sum, criterion) => sum + criterion.weight, 0) !== 100)
      context.addIssue({ code: "custom", path: ["rubricCriteria"], message: "Rubric weights must total 100." })
    if (!task.rubricCriteria.some((criterion) => criterion.required))
      context.addIssue({ code: "custom", path: ["rubricCriteria"], message: "At least one rubric criterion must be required." })
    const names = new Set<string>()
    for (const criterion of task.rubricCriteria) {
      const key = criterion.criterion.toLocaleLowerCase()
      if (names.has(key))
        context.addIssue({ code: "custom", path: ["rubricCriteria"], message: "Rubric criteria must be unique." })
      names.add(key)
    }
    if (
      (task.type.startsWith("code_") || task.type === "debugging") &&
      !["code", "text_with_code"].includes(task.expectedAnswerFormat)
    )
      context.addIssue({ code: "custom", path: ["expectedAnswerFormat"], message: "Code tasks need a code answer format." })
  })

export const practiceNodeIdSchema = z.uuid()
export const practiceTaskIdSchema = z.uuid()
export const practiceSubmissionInputSchema = z
  .object({
    submissionType: z.enum(submissionTypes),
    textContent: z.string().trim().max(12000).nullable().optional(),
    codeContent: z.string().max(24000).nullable().optional(),
    structuredAnswers: z.record(z.string(), z.string().trim().max(4000)).nullable().optional(),
    externalLink: z.url().max(2000).nullable().optional(),
    selfExplanation: z.string().trim().max(3000).nullable().optional(),
  })
  .strict()

export type PracticeTaskOutput = z.output<typeof practiceTaskOutputSchema>
export type PracticeGenerationOutput = z.output<typeof practiceGenerationOutputSchema>
export type PracticeSubmissionInput = z.output<typeof practiceSubmissionInputSchema>

/** Safe structural diagnostics for malformed AI rubrics; never includes learner content. */
export function practiceRubricDiagnostics(value: unknown) {
  const task = isRecord(value) ? value : null
  const criteria = Array.isArray(task?.rubricCriteria)
    ? task.rubricCriteria
    : isRecord(task?.rubric) && Array.isArray(task.rubric.criteria)
      ? task.rubric.criteria
      : null
  const weights = criteria
    ? criteria.map((criterion) => (isRecord(criterion) && typeof criterion.weight === "number" ? criterion.weight : null))
    : []
  return {
    criteriaCount: criteria?.length ?? null,
    criterionKeys: criteria
      ? criteria.map((criterion) => (isRecord(criterion) ? Object.keys(criterion).sort() : [])).slice(0, 6)
      : [],
    weights,
    weightSum: weights.every((weight) => typeof weight === "number")
      ? weights.reduce((sum, weight) => sum + (weight ?? 0), 0)
      : null,
    passingScore: task?.passingScore ?? (isRecord(task?.rubric) ? task.rubric.passingScore ?? null : null),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}
