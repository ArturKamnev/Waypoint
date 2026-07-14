import { reconcileEvaluations, type EvaluatorAssessment } from "@learn2future/core"

import type { PracticeTaskView } from "../practice/practice.types"
import type { EvaluationToolResult } from "./evaluation.tools"

export function normalizeAssessment(
  task: Pick<PracticeTaskView, "rubric" | "passingScore">,
  assessment: EvaluatorAssessment,
): EvaluatorAssessment {
  const byId = new Map(assessment.criteriaResults.map((result) => [result.criterionId, result]))
  const criteriaResults = task.rubric.criteria.map((criterion) => {
    const result = byId.get(criterion.id)
    const score = Math.max(0, Math.min(criterion.weight, Math.round(result?.score ?? 0)))
    return {
      criterionId: criterion.id,
      score,
      maxScore: criterion.weight,
      passed: Boolean(result?.passed) && score > 0,
      evidence: result?.evidence ?? "В ответе нет достаточного подтверждения по этому критерию.",
      feedback: result?.feedback ?? "Доработайте этот критерий в следующей попытке.",
    }
  })
  const score = Math.min(
    100,
    criteriaResults.reduce((total, criterion) => total + criterion.score, 0),
  )
  const requiredPassed = task.rubric.criteria
    .filter((criterion) => criterion.required)
    .every(
      (criterion) => criteriaResults.find((result) => result.criterionId === criterion.id)?.passed,
    )
  const eligibleToPass = score >= task.passingScore && requiredPassed
  return {
    ...assessment,
    criteriaResults,
    score,
    status:
      assessment.status === "passed" && !eligibleToPass ? "needs_revision" : assessment.status,
  }
}

export function shouldRunSecondary(input: {
  task: Pick<PracticeTaskView, "evaluationStrategy" | "passingScore" | "rubric">
  primary: EvaluatorAssessment
  tools: EvaluationToolResult[]
  userRequested: boolean
  confidenceThreshold?: number
}) {
  const threshold = input.confidenceThreshold ?? 0.75
  const nearPassing = Math.abs(input.primary.score - input.task.passingScore) <= 5
  const requiredAmbiguous = input.task.rubric.criteria.some(
    (criterion) =>
      criterion.required &&
      !input.primary.criteriaResults.some(
        (result) => result.criterionId === criterion.id && result.evidence.length >= 12,
      ),
  )
  const objective = input.tools.find(
    (result) => result.tool === "objective_answer" && result.status === "completed",
  )
  const toolPassed = objective?.evidence.passed
  const conflictsWithTool =
    typeof toolPassed === "boolean" && toolPassed !== (input.primary.status === "passed")
  return (
    input.task.evaluationStrategy === "ai_with_secondary_review" ||
    input.userRequested ||
    input.primary.requiresSecondaryReview ||
    input.primary.confidence < threshold ||
    nearPassing ||
    requiredAmbiguous ||
    conflictsWithTool
  )
}

export function finalizeAssessment(
  primary: EvaluatorAssessment,
  secondary: EvaluatorAssessment | null,
) {
  return reconcileEvaluations(primary, secondary)
}
