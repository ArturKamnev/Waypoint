import type { LearningProject } from "@learn2future/database"
import type { Locale } from "@/i18n/config"

import {
  learningProfileOutputSchema,
  type InterviewAnswers,
  type GoalValidationOutput,
  type LearningProfileOutput,
} from "./interview.schemas"

/** A deterministic profile used only after the structured AI pipeline is exhausted. */
export class LearningProfileFallbackFactory {
  static create(
    input: {
      project: Pick<LearningProject, "raw_goal" | "current_level" | "weekly_hours">
      validation: GoalValidationOutput
      answers: InterviewAnswers
    },
    locale: Locale = "ru",
  ): LearningProfileOutput {
    const preferredFormat = readChoice(input.answers, "preferred_format")
    const knownTopics = readTopics(input.answers, "known_topics")
    const constraints = readTopics(input.answers, "constraints")
    const goal = (input.validation.normalizedGoal || input.project.raw_goal).slice(0, 1_000)
    if (locale === "en")
      return learningProfileOutputSchema.parse({
        goal,
        direction: input.validation.detectedDirection,
        currentLevel: toCurrentLevel(input.project.current_level),
        targetOutcome: `Build practical confidence with “${goal}”.`.slice(0, 500),
        weeklyHours: input.project.weekly_hours ?? 5,
        preferredFormat: normalizePreferredFormat(preferredFormat),
        knownTopics,
        missingPrerequisites:
          input.project.current_level === "beginner"
            ? ["Core terms and regular practice"]
            : ["Check key foundations before the next topic"],
        constraints,
        summary:
          "A basic learning profile was created from your goal, level, and interview answers.",
      })

    return learningProfileOutputSchema.parse({
      goal,
      direction: input.validation.detectedDirection,
      currentLevel: toCurrentLevel(input.project.current_level),
      targetOutcome:
        `Последовательно освоить направление «${goal}» и применить знания в небольшой практической работе.`.slice(
          0,
          500,
        ),
      weeklyHours: input.project.weekly_hours ?? 5,
      preferredFormat: normalizePreferredFormat(preferredFormat),
      knownTopics,
      missingPrerequisites:
        input.project.current_level === "beginner"
          ? ["Базовые термины и регулярная практика"]
          : ["Проверка ключевых основ перед следующей темой"],
      constraints,
      summary:
        "Использован базовый учебный профиль. Он опирается на цель, уровень и ответы из интервью; при необходимости его можно уточнить в следующих шагах.",
    })
  }
}

function readChoice(answers: InterviewAnswers, id: string) {
  const value = answers[id]
  return typeof value === "string" ? value : ""
}

function readTopics(answers: InterviewAnswers, id: string) {
  const value = answers[id]
  const items = Array.isArray(value) ? value : typeof value === "string" ? [value] : []
  return items
    .map((item) => item.trim().slice(0, 160))
    .filter(Boolean)
    .slice(0, 8)
}

function isPreferredFormat(value: string): value is "text" | "video" | "interactive" | "mixed" {
  return ["text", "video", "interactive", "mixed"].includes(value)
}

function normalizePreferredFormat(value: string): "text" | "video" | "interactive" | "mixed" {
  const formats: Record<string, "text" | "video" | "interactive" | "mixed"> = {
    Текст: "text",
    Видео: "video",
    Практика: "interactive",
    "Смешанный формат": "mixed",
  }
  return isPreferredFormat(value) ? value : (formats[value] ?? "mixed")
}

function toCurrentLevel(value: string | null): "beginner" | "foundations" | "small_projects" {
  return value === "foundations" || value === "small_projects" ? value : "beginner"
}
