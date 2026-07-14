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

export type InterviewActionResult =
  | { status: "error"; message: string }
  | { status: "success"; interview: ProjectInterviewView; message?: string }
