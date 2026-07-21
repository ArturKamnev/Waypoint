import type {
  GoalValidationOutput,
  InterviewAnswers,
  InterviewQuestion,
  LearningProfileOutput,
} from "./interview.schemas"

export type InterviewStatus = "pending" | "questions_ready" | "completed" | "failed"

export interface ProjectInterviewView {
  id: string
  status: InterviewStatus
  validatorResult: GoalValidationOutput | null
  questions: InterviewQuestion[]
  answers: InterviewAnswers
  learningProfile: LearningProfileOutput | null
  usedFallback: boolean
}

export type InterviewActionCode =
  | "INTERVIEW_PROJECT_UNAVAILABLE"
  | "INTERVIEW_ANSWER_SAVE_FAILED"
  | "INTERVIEW_NOT_READY"
  | "INTERVIEW_DATA_INVALID"
  | "INTERVIEW_ANSWERS_INVALID"
  | "INTERVIEW_GOAL_UPDATE_FAILED"
  | "AI_USER_DAILY_REQUEST_LIMIT"
  | "AI_DISABLED"
  | "AI_INVALID_OUTPUT"
  | "AI_REQUEST_FAILED"
  | "INTERVIEW_QUESTIONS_READY"
  | "INTERVIEW_ANSWERS_SAVED"
  | "INTERVIEW_PROFILE_READY"
  | "INTERVIEW_FALLBACK_APPLIED"
  | "INTERVIEW_SUGGESTED_GOAL_APPLIED"

export type InterviewActionResult =
  | { status: "error"; code: InterviewActionCode }
  | { status: "success"; interview: ProjectInterviewView; code: InterviewActionCode }
