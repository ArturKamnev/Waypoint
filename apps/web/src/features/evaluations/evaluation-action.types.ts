export const EVALUATION_ACTION_CODES = [
  "EVALUATION_UNAVAILABLE",
  "EVALUATION_ALREADY_READY",
  "EVALUATION_START_FAILED",
  "EVALUATION_IN_PROGRESS",
  "EVALUATION_PASSED",
  "EVALUATION_COMPLETED",
  "EVALUATION_FAILED",
] as const

export type EvaluationActionCode = (typeof EVALUATION_ACTION_CODES)[number]

export type EvaluationActionResult = {
  status: "evaluated" | "evaluating" | "evaluation_failed" | "error"
  code: EvaluationActionCode
}
