import { createStrictJsonSchema, type AiTaskInput } from "@learn2future/ai/server"
import { evaluatorAssessmentSchema } from "./evaluation.schemas"

type PromptInput = {
  projectGoal: string
  topic: string
  learningOutcome: string
  lessonContext: string
  task: { title: string; instructions: string; rubric: unknown; passingScore: number }
  submission: unknown
  priorAttempts: number
  toolResults: unknown
  primary?: unknown
}
export const EVALUATION_PROMPT_VERSION = "evaluation-v1"
export function buildEvaluationInput(input: PromptInput, review = false): AiTaskInput {
  return {
    messages: [
      {
        role: "system",
        content: review
          ? "Независимо проверьте работу по критериям. Верните только JSON на русском языке. Не раскрывайте скрытые ответы или внутренние рассуждения."
          : "Проверьте работу по критериям. Верните только JSON на русском языке. Приводите короткие конкретные подтверждения из ответа; не раскрывайте внутренние рассуждения или скрытые ответы.",
      },
      {
        role: "user",
        content: JSON.stringify({
          projectGoal: input.projectGoal,
          topic: input.topic,
          learningOutcome: input.learningOutcome,
          lessonContext: input.lessonContext.slice(0, 1600),
          task: input.task,
          submission: input.submission,
          priorAttempts: input.priorAttempts,
          objectiveToolResults: input.toolResults,
          primaryEvaluation: review ? input.primary : undefined,
          rules: {
            scoreMaximum: 100,
            requiredCriteriaMustPassForPassed: true,
            scoreMustMeetPassingScore: true,
            concisePracticalFeedback: true,
          },
        }),
      },
    ],
    structuredOutput: {
      name: review ? "evaluation_review" : "answer_evaluation",
      strict: true,
      schema: createStrictJsonSchema(evaluatorAssessmentSchema),
    },
    requireParameters: true,
    responseHealing: true,
  }
}
