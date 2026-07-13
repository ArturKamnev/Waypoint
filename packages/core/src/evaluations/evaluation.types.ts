export const EVALUATION_STATUSES = [
  "passed",
  "retry",
  "needs_revision",
  "secondary_review",
] as const
export type EvaluationStatus = (typeof EVALUATION_STATUSES)[number]

export type EvaluationCriterionResult = {
  criterionId: string
  score: number
  maxScore: number
  passed: boolean
  evidence: string
  feedback: string
}

export type EvaluatorAssessment = {
  status: EvaluationStatus
  score: number
  confidence: number
  criteriaResults: EvaluationCriterionResult[]
  strengths: string[]
  mistakes: string[]
  missingConcepts: string[]
  feedback: string
  nextAction: string
  requiresSecondaryReview: boolean
}

export type ReconciledEvaluation = {
  status: Exclude<EvaluationStatus, "secondary_review">
  score: number
  feedback: Pick<
    EvaluatorAssessment,
    "criteriaResults" | "strengths" | "mistakes" | "missingConcepts" | "feedback" | "nextAction"
  >
  reviewReason: string | null
}
