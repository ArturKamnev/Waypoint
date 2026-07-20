import type { LearningProject, RoadmapNode } from "@learn2future/database"
import { createStrictJsonSchema, type AiTaskInput } from "@learn2future/ai/server"

import type { LearningProfileOutput } from "../interviews/interview.schemas"
import { lessonOutputSchema, type LessonRegenerationReason } from "./lesson.schemas"

export const LESSON_PROMPT_VERSION = "lesson-v1"
export function buildLessonGenerationInput(input: {
  project: Pick<LearningProject, "raw_goal">
  profile: Pick<LearningProfileOutput, "currentLevel" | "preferredFormat" | "knownTopics" | "constraints">
  node: Pick<
    RoadmapNode,
    "title" | "description" | "learning_outcome" | "difficulty" | "estimated_minutes" | "type"
  >
  prerequisites: readonly Pick<RoadmapNode, "title" | "learning_outcome">[]
  completedNodes: readonly Pick<RoadmapNode, "title" | "learning_outcome">[]
  reason?: LessonRegenerationReason | undefined
}): AiTaskInput {
  return {
    messages: [
      {
        role: "system",
        content:
          "You are Waypoint's personal learning mentor. Return only the requested JSON. Prepare one clear, concise lesson for the current roadmap topic. Do not create a practice task, evaluation, course, or future lessons. Explain technical terms plainly for the learner; code examples are explanatory only. Include at least two sections and at least two knowledge-check questions. Free-text questions use null options; choice questions include two to six options.",
      },
      {
        role: "user",
        content: JSON.stringify({
          projectGoal: input.project.raw_goal,
          learningProfile: {
            currentLevel: input.profile.currentLevel,
            preferredFormat: input.profile.preferredFormat,
            knownTopics: input.profile.knownTopics,
            constraints: input.profile.constraints,
          },
          currentNode: {
            title: input.node.title,
            description: input.node.description,
            learningOutcome: input.node.learning_outcome,
            difficulty: input.node.difficulty,
            estimatedMinutes: input.node.estimated_minutes,
            type: input.node.type,
          },
          prerequisites: input.prerequisites.map((node) => ({
            title: node.title,
            outcome: node.learning_outcome,
          })),
          previouslyPassedTopics: input.completedNodes.map((node) => ({
            title: node.title,
            outcome: node.learning_outcome,
          })),
          regenerationReason: input.reason ?? null,
          responseShape: {
            title: "string",
            introduction: "string",
            learningObjectives: ["string"],
            sections: [{ heading: "string", content: "string" }],
            examples: [
              {
                title: "string",
                description: "string",
                code: "string | null",
                language: "string | null",
              },
            ],
            commonMistakes: ["string"],
            knowledgeCheck: [
              {
                id: "string",
                question: "string",
                type: "single_choice | multiple_choice | free_text",
                options: ["string"],
                expectedConcepts: ["string"],
              },
            ],
            summary: "string",
          },
        }),
      },
    ],
    structuredOutput: {
      name: "lesson",
      strict: true,
      schema: createStrictJsonSchema(lessonOutputSchema),
    },
    requireParameters: true,
  }
}
