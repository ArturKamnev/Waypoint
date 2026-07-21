import { createStrictJsonSchema, type AiTaskInput } from "@learn2future/ai/server"

import { evaluatorAiResponseSchema } from "./evaluation.schemas"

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
          ? "Independently review the work against its criteria. Return only the requested JSON. Do not reveal hidden answers or internal reasoning."
          : "Assess the work against its criteria. Return only the requested JSON with short, concrete evidence from the submission. Do not reveal internal reasoning or hidden answers.",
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
            criterionScoreScale:
              "Each criterionResults[].score is a percentage of that single criterion from 0 to 100, not weighted points. Use 100 when the criterion is fully met and 0 when it is not met. The server applies rubric weights.",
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
      schema: createStrictJsonSchema(evaluatorAiResponseSchema),
    },
    requireParameters: true,
  }
}
