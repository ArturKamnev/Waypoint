import type { LearningProject, RoadmapNode } from "@learn2future/database"
import { createStrictJsonSchema, type AiTaskInput } from "@learn2future/ai/server"

import type { LearningProfileOutput } from "../interviews/interview.schemas"
import { lessonOutputSchema, type LessonRegenerationReason } from "./lesson.schemas"

export const LESSON_PROMPT_VERSION = "lesson-v2"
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
          "You are Waypoint's personal learning mentor. Return only the requested JSON for one lesson. Keep the lesson compact and practical so the JSON always finishes within the output budget. Use 2 to 4 concise sections; keep each section focused and preferably under 900 characters. Include 1 or 2 short examples, 1 to 3 common mistakes, and exactly 2 concise knowledge-check questions. Keep the introduction and summary brief. Do not repeat the same explanation across fields. Do not create a practice task, evaluation, course, future lessons, IDs beyond short knowledge-check IDs, metadata, timestamps, or HTML. Explain technical terms plainly for the learner; code examples are explanatory only. Free-text questions use null options; choice questions include two to four options.",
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
          outputRules: {
            sections: "2 to 4 concise sections; each preferably <= 900 characters",
            examples: "1 to 2 concise examples",
            commonMistakes: "1 to 3 concise items",
            knowledgeCheck: "exactly 2 concise questions",
            introduction: "brief",
            summary: "brief",
            avoidRepetition: true,
          },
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
