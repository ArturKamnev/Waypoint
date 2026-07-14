import type { ProjectInterview } from "@learn2future/database"

import {
  goalValidationOutputSchema,
  interviewAnswersSchema,
  interviewQuestionSchema,
  learningProfileOutputSchema,
} from "./interview.schemas"
import type { InterviewStatus, ProjectInterviewView } from "./interview.types"

export function toInterviewView(interview: ProjectInterview): ProjectInterviewView {
  const status = parseInterviewStatus(interview.status)
  const validator = goalValidationOutputSchema.safeParse(interview.validator_result)
  const questions = interviewQuestionSchema.array().safeParse(interview.questions)
  const answers = interviewAnswersSchema.safeParse(interview.answers)
  const profile = learningProfileOutputSchema.safeParse(interview.learning_profile)

  return {
    id: interview.id,
    status,
    validatorResult: validator.success ? validator.data : null,
    questions: questions.success ? questions.data : [],
    answers: answers.success ? answers.data : {},
    learningProfile: profile.success ? profile.data : null,
    usedFallback: interview.actual_model === "deterministic_fallback",
  }
}

function parseInterviewStatus(status: string): InterviewStatus {
  return status === "pending" ||
    status === "questions_ready" ||
    status === "completed" ||
    status === "failed"
    ? status
    : "failed"
}
