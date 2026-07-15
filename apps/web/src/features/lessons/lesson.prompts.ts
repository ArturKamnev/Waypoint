import type { LearningProject, RoadmapNode } from "@learn2future/database"
import { createStrictJsonSchema, type AiTaskInput } from "@learn2future/ai/server"
import type { LearningProfileOutput } from "../interviews/interview.schemas"
import { lessonOutputSchema, type LessonRegenerationReason } from "./lesson.schemas"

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
          "Ты персональный наставник Waypoint. Верни только JSON. Язык ответа: русский. Подготовь один понятный и краткий урок по текущей теме учебного плана; не создавай задания, проверку, курс или будущие уроки. Все пользовательские названия, описания, категории и теги возвращай только на русском языке. Английские названия технологий допустимы, но объясняй их простыми словами для новичка. Примеры кода служат только для объяснения.",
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
    responseHealing: true,
  }
}
