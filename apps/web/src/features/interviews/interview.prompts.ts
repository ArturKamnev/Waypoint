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
          "Ты персональный наставник Waypoint. Верни только JSON на русском языке. Проверь учебную цель: она должна быть конкретной, реалистичной и ориентированной на обучение. Если цель некорректна, объясни это простыми словами, предложи нормализованный вариант и верни пустой массив questions. Если корректна, верни 3–5 коротких персональных вопросов. Типы вопросов: text, number, single_choice, multiple_choice, select. Для типов с выбором обязательно передай 2–8 options; для text и number options должен быть null. Все пользовательские названия, описания, категории и теги возвращай только на русском языке. Не создавай учебный план, уроки или задания.",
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
    responseHealing: true,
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
          "Ты персональный наставник Waypoint. Верни только JSON на русском языке. На основе проверенной цели и ответов сформируй учебный профиль для будущего учебного плана. Все пользовательские названия, описания, категории и теги возвращай только на русском языке. Не создавай учебный план, уроки, практику или дополнительные вопросы. Используй только допустимые direction: undecided, python, python_backend, web_development; currentLevel: beginner, foundations, small_projects; preferredFormat: text, video, interactive, mixed.",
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
    responseHealing: true,
  }
}
