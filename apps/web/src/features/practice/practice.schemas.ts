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
    criteria: z.array(rubricCriterionSchema).min(2).max(8),
    passingScore: z.number().int().min(40).max(100),
  })
  .strict()
  .superRefine((rubric, context) => {
    if (rubric.criteria.reduce((sum, criterion) => sum + criterion.weight, 0) !== 100)
      context.addIssue({ code: "custom", message: "Rubric weights must total 100." })
    const ids = new Set<string>()
    for (const criterion of rubric.criteria) {
      if (ids.has(criterion.id))
        context.addIssue({ code: "custom", message: "Rubric criterion IDs must be unique." })
      ids.add(criterion.id)
    }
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
    passingScore: z.number().int().min(40).max(100),
    toolRequirements: z.array(text(2, 180)).max(6),
    objectiveConfig: objectiveEvaluationConfigSchema.nullable().optional().default(null),
  })
  .strict()
  .superRefine((task, context) => {
    if (new Set(task.submissionTypes).size !== task.submissionTypes.length)
      context.addIssue({ code: "custom", message: "Submission types must be unique." })
    if (task.passingScore !== task.rubric.passingScore)
      context.addIssue({ code: "custom", message: "Task and rubric passing scores must match." })
    if (task.taskType.startsWith("code_") || task.taskType === "debugging") {
      if (!task.submissionTypes.some((type) => type === "code" || type === "text_with_code"))
        context.addIssue({ code: "custom", message: "Code tasks need a code submission type." })
    }
  })

export const practiceNodeIdSchema = z.uuid("Некорректный идентификатор темы.")
export const practiceTaskIdSchema = z.uuid("Некорректный идентификатор задания.")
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
export type PracticeSubmissionInput = z.output<typeof practiceSubmissionInputSchema>
