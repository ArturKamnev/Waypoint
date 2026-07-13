import type { LearningProject, RoadmapNode } from "@learn2future/database"
import type { AiTaskInput } from "@learn2future/ai/server"
import type { LearningProfileOutput } from "../interviews/interview.schemas"
import type { LessonRegenerationReason } from "./lesson.schemas"

export const LESSON_PROMPT_VERSION = "lesson-v1"
export function buildLessonGenerationInput(input: {
  project: LearningProject
  profile: LearningProfileOutput
  node: RoadmapNode
  prerequisites: RoadmapNode[]
  completedNodes: RoadmapNode[]
  reason?: LessonRegenerationReason | undefined
}): AiTaskInput {
  return {
    messages: [
      {
        role: "system",
        content:
          "You are Learn2Future's AI mentor. Return only JSON. Produce one focused, readable lesson for the current roadmap topic; do not create practice tasks, grading, a course, or future lessons. Keep the lesson concise and structured. Code examples are explanatory text only and never executable. Use Russian unless source terminology is clearer in English.",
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
  }
}
