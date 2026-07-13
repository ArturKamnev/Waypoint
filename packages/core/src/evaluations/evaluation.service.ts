import type { EvaluatorAssessment, ReconciledEvaluation } from "./evaluation.types"

const SCORE_DELTA = 10

export function reconcileEvaluations(
  primary: EvaluatorAssessment,
  secondary: EvaluatorAssessment | null,
): ReconciledEvaluation {
  const assessment = secondary ? reconcilePair(primary, secondary) : primary
  const status: ReconciledEvaluation["status"] =
    assessment.status === "passed" ||
    assessment.status === "retry" ||
    assessment.status === "needs_revision"
      ? assessment.status
      : "needs_revision"
  return {
    status,
    score: Math.max(0, Math.min(100, Math.round(assessment.score))),
    feedback: {
      criteriaResults: assessment.criteriaResults,
      strengths: assessment.strengths,
      mistakes: assessment.mistakes,
      missingConcepts: assessment.missingConcepts,
      feedback: assessment.feedback,
      nextAction: assessment.nextAction,
    },
    reviewReason: secondary ? reviewReason(primary, secondary) : null,
  }
}

function reconcilePair(primary: EvaluatorAssessment, secondary: EvaluatorAssessment) {
  const requiredConflict = primary.criteriaResults.some((criterion) => {
    const other = secondary.criteriaResults.find(
      (candidate) => candidate.criterionId === criterion.criterionId,
    )
    return other && criterion.passed !== other.passed
  })
  if (requiredConflict && (primary.status === "passed" || secondary.status === "passed"))
    return { ...primary, status: "needs_revision", score: Math.min(primary.score, secondary.score) }
  if (
    primary.status === secondary.status &&
    Math.abs(primary.score - secondary.score) <= SCORE_DELTA
  )
    return primary.confidence >= secondary.confidence ? primary : secondary
  if (primary.confidence < secondary.confidence) return secondary
  if (secondary.confidence < primary.confidence) return primary
  if (primary.status === "passed" || secondary.status === "passed")
    return { ...primary, status: "needs_revision", score: Math.min(primary.score, secondary.score) }
  return primary
}

function reviewReason(primary: EvaluatorAssessment, secondary: EvaluatorAssessment) {
  if (primary.status !== secondary.status) return "Evaluator statuses differed."
  if (Math.abs(primary.score - secondary.score) > SCORE_DELTA)
    return "Evaluator scores differed materially."
  return "Secondary review confirmed the result."
}
