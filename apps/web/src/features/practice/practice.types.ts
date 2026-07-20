import type { Evaluation, PracticeSubmission, PracticeTask } from "@learn2future/database"

import { practiceTaskOutputSchema, type PracticeTaskOutput } from "./practice.schemas"

export type PracticeTaskView = PracticeTaskOutput & {
  /** Derived from rubric; it is not an independent task-level source of truth. */
  passingScore: number
  id: string
  status: "generating" | "ready" | "fallback_ready" | "failed" | "archived"
  generationVersion: number
}
export type PracticeSubmissionView = {
  id: string
  attemptNumber: number
  status: "draft" | "submitted" | "evaluating" | "evaluated" | "evaluation_failed"
  submissionType: string
  textContent: string | null
  codeContent: string | null
  structuredAnswers: Record<string, string> | null
  externalLink: string | null
  selfExplanation: string | null
}
export type EvaluationView = {
  status: "passed" | "retry" | "needs_revision" | "evaluation_failed"
  score: number
  unlockApplied: boolean
  reviewReason: string | null
  feedback: {
    criteriaResults: {
      criterionId: string
      score: number
      maxScore: number
      passed: boolean
      evidence: string
      feedback: string
    }[]
    strengths: string[]
    mistakes: string[]
    missingConcepts: string[]
    feedback: string
    nextAction: string
  }
}

/**
 * Stable server-to-client result codes. The client resolves these through the
 * learner dictionary, so server actions never leak a locale-specific message.
 */
export type PracticeActionCode =
  | "PRACTICE_UNAVAILABLE"
  | "PRACTICE_GENERATING"
  | "PRACTICE_NOT_READY"
  | "PRACTICE_REGENERATION_CONFIRMATION_REQUIRED"
  | "PRACTICE_REGENERATION_PREPARE_FAILED"
  | "PRACTICE_DATA_INVALID"
  | "PRACTICE_FALLBACK_APPLIED"
  | "PRACTICE_SUBMISSION_INVALID"
  | "PRACTICE_SUBMISSION_TYPE_UNSUPPORTED"
  | "PRACTICE_SUBMISSION_REQUIRED"
  | "PRACTICE_SUBMISSION_ALREADY_SENT"
  | "PRACTICE_SUBMISSION_AWAITING_EVALUATION"
  | "PRACTICE_SUBMISSION_SAVE_FAILED"
  | "PRACTICE_DRAFT_SAVED"
  | "PRACTICE_SUBMISSION_SAVED"
  | "AI_USER_DAILY_REQUEST_LIMIT"
  | "AI_TIMEOUT"
  | "AI_INVALID_OUTPUT"
  | "AI_DISABLED"
  | "PRACTICE_GENERATION_FAILED"

export type PracticeActionResult =
  | {
      status: "ready"
      task: PracticeTaskView
      submission: PracticeSubmissionView | null
      evaluation: EvaluationView | null
      code?: PracticeActionCode
    }
  | { status: "generating"; code: PracticeActionCode }
  | { status: "confirmation_required"; code: PracticeActionCode }
  | { status: "saved"; submission: PracticeSubmissionView; code: PracticeActionCode }
  | { status: "submitted"; submission: PracticeSubmissionView; code: PracticeActionCode }
  | { status: "error"; code: PracticeActionCode }

export function toPracticeTaskView(task: PracticeTask): PracticeTaskView | null {
  const rubric = isObject(task.rubric) ? task.rubric : null
  const parsed = practiceTaskOutputSchema.safeParse({
    ...(isObject(task.content) ? task.content : {}),
    taskType: task.task_type,
    submissionTypes: task.submission_types,
    evaluationStrategy: task.evaluation_strategy,
    title: task.title,
    instructions: task.instructions,
    rubric,
    toolRequirements: task.tool_requirements,
  })
  return parsed.success
    ? {
        ...parsed.data,
        passingScore: parsed.data.rubric.passingScore,
        id: task.id,
        status: task.status as PracticeTaskView["status"],
        generationVersion: task.generation_version,
      }
    : null
}

export function toPracticeSubmissionView(submission: PracticeSubmission): PracticeSubmissionView {
  const structured = submission.structured_answers
  return {
    id: submission.id,
    attemptNumber: submission.attempt_number,
    status: submission.status as PracticeSubmissionView["status"],
    submissionType: submission.submission_type,
    textContent: submission.text_content,
    codeContent: submission.code_content,
    structuredAnswers: isStringRecord(structured) ? structured : null,
    externalLink: submission.external_link,
    selfExplanation: submission.self_explanation,
  }
}
export function toEvaluationView(evaluation: Evaluation): EvaluationView | null {
  const raw = evaluation.final_feedback
  if (
    !isObject(raw) ||
    !Array.isArray(raw.criteriaResults) ||
    !Array.isArray(raw.strengths) ||
    !Array.isArray(raw.mistakes) ||
    !Array.isArray(raw.missingConcepts) ||
    typeof raw.feedback !== "string" ||
    typeof raw.nextAction !== "string"
  )
    return null
  const criteriaResults = raw.criteriaResults.filter(isCriterionResult)
  if (criteriaResults.length !== raw.criteriaResults.length) return null
  return {
    status: evaluation.final_status as EvaluationView["status"],
    score: evaluation.final_score,
    unlockApplied: evaluation.unlock_applied,
    reviewReason: evaluation.review_reason,
    feedback: {
      criteriaResults,
      strengths: raw.strengths.filter(isString),
      mistakes: raw.mistakes.filter(isString),
      missingConcepts: raw.missingConcepts.filter(isString),
      feedback: raw.feedback,
      nextAction: raw.nextAction,
    },
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}
function isStringRecord(value: unknown): value is Record<string, string> {
  return isObject(value) && Object.values(value).every((entry) => typeof entry === "string")
}
function isString(value: unknown): value is string {
  return typeof value === "string"
}
function isCriterionResult(
  value: unknown,
): value is EvaluationView["feedback"]["criteriaResults"][number] {
  return (
    isObject(value) &&
    typeof value.criterionId === "string" &&
    typeof value.score === "number" &&
    typeof value.maxScore === "number" &&
    typeof value.passed === "boolean" &&
    typeof value.evidence === "string" &&
    typeof value.feedback === "string"
  )
}
