import type { AiTaskInput } from "@learn2future/ai/server"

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
          ? "Independently review the submitted work against the rubric. Return JSON only. Do not reveal hidden answers or reasoning."
          : "Evaluate the submitted work against the rubric. Return JSON only. Cite short concrete evidence from the submission; do not reveal chain-of-thought or hidden answers.",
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
  }
}
