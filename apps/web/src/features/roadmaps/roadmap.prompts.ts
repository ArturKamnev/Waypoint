import type { LearningProject, ProjectInterview } from "@learn2future/database"
import type { AiTaskInput } from "@learn2future/ai/server"

import type { LearningProfileOutput } from "../interviews/interview.schemas"
import { roadmapJsonSchema, type RoadmapGenerationOutput } from "./roadmap.schemas"

export const ROADMAP_PROMPT_VERSION = "roadmap-v3-compact-structured"
export const ROADMAP_SCHEMA_VERSION = "learning-roadmap-v3"

export function buildRoadmapGenerationInput(
  project: LearningProject,
  interview: ProjectInterview,
  profile: LearningProfileOutput,
): AiTaskInput {
  const messages: AiTaskInput["messages"] = [
    {
      role: "system",
      content:
        "Ты персональный наставник Waypoint. Верни только JSON. Язык ответа: русский. Создай редактируемый учебный план, а не уроки и не курс: 8–12 тем. Каждое описание — 1–3 простых русских предложения, результат обучения — одно измеримое действие, последняя тема — практическая или итоговый проект. Обязательные зависимости не образуют циклов. Все пользовательские названия, описания, категории и теги возвращай только на русском языке. Английские названия технологий допустимы, но профессиональные термины объясняй простыми словами.",
    },
    {
      role: "user",
      content: JSON.stringify({
        project: {
          title: project.title,
          goal: project.raw_goal,
          direction: project.direction,
          currentLevel: project.current_level,
          weeklyHours: project.weekly_hours,
        },
        learningProfile: profile,
        interviewAnswers: interview.answers,
        responseShape: {
          title: "string",
          description: "string",
          estimatedWeeks: "integer",
          nodes: [
            {
              temporaryId: "unique string",
              title: "string",
              description: "string",
              learningOutcome: "string",
              difficulty: "beginner | intermediate | advanced",
              estimatedMinutes: "integer",
              type: "foundation | theory | practice | project | checkpoint",
              orderIndex: "integer",
            },
          ],
          edges: [
            {
              sourceTemporaryId: "node temporaryId",
              targetTemporaryId: "node temporaryId",
              type: "required | recommended",
            },
          ],
        },
      }),
    },
  ]
  const structuredOutput = {
    name: "learning_roadmap",
    strict: true as const,
    schema: roadmapJsonSchema,
  }
  return {
    messages,
    structuredOutput,
    requireParameters: true,
    responseHealing: true,
    maxOutputTokens: 2800,
  }
}

export function buildCompactRoadmapGenerationInput(
  project: LearningProject,
  interview: ProjectInterview,
  profile: LearningProfileOutput,
): AiTaskInput {
  const input = buildRoadmapGenerationInput(project, interview, profile)
  return {
    ...input,
    messages: [
      {
        role: "system",
        content:
          "Верни только JSON на русском языке. Создай компактный учебный план, не уроки: ровно 8 тем, короткие понятные названия, по одному короткому описанию и измеримому результату, в конце — практика или итоговый проект. Обязательные зависимости не образуют циклов.",
      },
      input.messages[1]!,
    ],
    maxOutputTokens: 2600,
  }
}

export function buildRoadmapRepairInput(
  invalidOutput: unknown,
  issuePaths: readonly string[],
): AiTaskInput {
  return {
    messages: [
      {
        role: "system",
        content:
          "Исправь только структуру JSON по переданной схеме. Сохрани смысл учебного плана и русский язык. Верни только исправленный объект без пояснений.",
      },
      {
        role: "user",
        content: JSON.stringify({ invalidOutput, issuePaths, schema: roadmapJsonSchema }),
      },
    ],
    structuredOutput: { name: "learning_roadmap_repair", strict: true, schema: roadmapJsonSchema },
    requireParameters: true,
    responseHealing: true,
    maxOutputTokens: 1800,
  }
}

export function buildRoadmapReviewInput(
  project: LearningProject,
  profile: LearningProfileOutput,
  roadmap: RoadmapGenerationOutput,
): AiTaskInput {
  return {
    messages: [
      {
        role: "system",
        content:
          "Ты проверяешь учебный план. Верни только исправленный JSON на русском языке в заданной форме. Не добавляй уроки и упражнения. Проверь зависимости, доступное время в неделю, уникальность названий и отсутствие циклов. Сохрани 8–12 тем.",
      },
      {
        role: "user",
        content: JSON.stringify({
          project: { goal: project.raw_goal, weeklyHours: project.weekly_hours },
          learningProfile: profile,
          candidateRoadmap: roadmap,
        }),
      },
    ],
  }
}
