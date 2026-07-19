import { z } from "zod"

import { practiceRubricSchema } from "../practice/practice.schemas"

const shortText = z.string().trim().min(1).max(600)

export const evaluationCriterionResultSchema = z
  .object({
    criterionId: z.string().trim().min(1).max(80),
    score: z.number().min(0).max(100),
    maxScore: z.number().int().min(1).max(100),
    passed: z.boolean(),
    evidence: shortText,
    feedback: shortText,
  })
  .strict()

export const evaluatorAssessmentSchema = z
  .object({
    status: z.enum(["passed", "retry", "needs_revision", "secondary_review"]),
    score: z.number().min(0).max(100),
    confidence: z.number().min(0).max(1),
    criteriaResults: z.array(evaluationCriterionResultSchema).min(1).max(8),
    strengths: z.array(shortText).max(4),
    mistakes: z.array(shortText).max(5),
    missingConcepts: z.array(shortText).max(5),
    feedback: shortText,
    nextAction: shortText,
    requiresSecondaryReview: z.boolean(),
  })
  .strict()

/** The model supplies evidence only. Scores, pass/fail, and unlocking are server decisions. */
export const evaluatorAiResponseSchema = z
  .object({
    criterionResults: z
      .array(
        z
          .object({
            criterionId: z.string().trim().min(1).max(80),
            score: z.number().min(0).max(100),
            evidence: shortText,
            feedback: shortText,
          })
          .strict(),
      )
      .min(1)
      .max(8),
    summary: shortText,
    confidence: z.number().min(0).max(1),
  })
  .strict()

export const objectiveEvaluationConfigSchema = z
  .object({
    mode: z.enum(["multiple_choice", "classification", "structured", "exact"]),
    expectedAnswers: z.record(
      z.string().min(1).max(120),
      z.union([z.string().min(1).max(4000), z.array(z.string().min(1).max(4000)).min(1).max(20)]),
    ),
    allowPartialMatch: z.boolean().default(false),
  })
  .strict()

export const generatedObjectiveConfigSchema = objectiveEvaluationConfigSchema.nullable()
export const evaluationFeedbackSchema = z
  .object({
    criteriaResults: z.array(evaluationCriterionResultSchema),
    strengths: z.array(shortText),
    mistakes: z.array(shortText),
    missingConcepts: z.array(shortText),
    feedback: shortText,
    nextAction: shortText,
  })
  .strict()

export type EvaluatorAssessment = z.output<typeof evaluatorAssessmentSchema>
export type EvaluatorAiResponse = z.output<typeof evaluatorAiResponseSchema>
export type ObjectiveEvaluationConfig = z.output<typeof objectiveEvaluationConfigSchema>
export type EvaluationFeedback = z.output<typeof evaluationFeedbackSchema>
export { practiceRubricSchema }
