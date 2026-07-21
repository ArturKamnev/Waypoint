import type { LearningProject } from "@learn2future/database"
import { createStrictJsonSchema, type AiTaskInput } from "@learn2future/ai/server"

import {
  goalValidationOutputSchema,
  learningProfileOutputSchema,
  type GoalValidationOutput,
  type InterviewAnswers,
  type InterviewQuestion,
} from "./interview.schemas"

export function buildGoalValidationInput(project: LearningProject): AiTaskInput {
  return {
    messages: [
      {
        role: "system",
        content:
          "You are Waypoint's personal learning mentor. Return only the requested JSON. Assess whether the learning goal is specific, realistic, and suitable for learning. If it needs clarification, explain why plainly, suggest a normalized goal, and return no questions. An invalid-goal normalizedGoal must be a fully actionable replacement with a concrete technology, one specific deliverable, and an explicit duration or deadline (for example, \"within 12 weeks\"); never use placeholders such as \"a defined timeframe\". If it is valid, return three to five short personal questions. Choice questions require two to eight options; text and number questions require null options. Do not create a roadmap, lesson, or practice task.",
      },
      {
        role: "user",
        content: JSON.stringify({
          projectTitle: project.title,
          learningGoal: project.raw_goal,
          directionHint: project.direction,
          levelHint: project.current_level,
          weeklyHoursHint: project.weekly_hours,
          responseShape: {
            isValid: "boolean",
            normalizedGoal: "string",
            detectedDirection: "undecided | python | python_backend | web_development",
            clarification: "string | null",
            warnings: ["string"],
            questions: [
              { id: "string", text: "string", type: "string", required: "boolean", options: [] },
            ],
          },
        }),
      },
    ],
    structuredOutput: {
      name: "goal_validation",
      strict: true,
      schema: createStrictJsonSchema(goalValidationOutputSchema),
    },
    requireParameters: true,
  }
}

export function buildInterviewSummaryInput(
  project: LearningProject,
  validation: GoalValidationOutput,
  questions: readonly InterviewQuestion[],
  answers: InterviewAnswers,
): AiTaskInput {
  return {
    messages: [
      {
        role: "system",
        content:
          "You are Waypoint's personal learning mentor. Return only the requested JSON. Create a concise learner profile from the validated goal and interview answers for later roadmap generation. Do not create a roadmap, lesson, practice task, or extra interview questions. Keep enum values exactly as specified by the schema.",
      },
      {
        role: "user",
        content: JSON.stringify({
          originalGoal: project.raw_goal,
          validation,
          questions,
          answers,
          responseShape: {
            goal: "string",
            direction: "string",
            currentLevel: "string",
            targetOutcome: "string",
            weeklyHours: "integer 1-80",
            preferredFormat: "string",
            knownTopics: ["string"],
            missingPrerequisites: ["string"],
            constraints: ["string"],
            summary: "string",
          },
        }),
      },
    ],
    structuredOutput: {
      name: "learning_profile",
      strict: true,
      schema: createStrictJsonSchema(learningProfileOutputSchema),
    },
    requireParameters: true,
  }
}
