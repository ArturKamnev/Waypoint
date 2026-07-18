import type { LearningProject } from "@learn2future/database"

import { goalValidationOutputSchema, type GoalValidationOutput } from "./interview.schemas"

/** A deterministic interview starter used only after the structured AI pipeline is exhausted. */
export class GoalValidationFallbackFactory {
  static create(
    project: Pick<LearningProject, "raw_goal" | "direction">,
  ): GoalValidationOutput {
    const goal = project.raw_goal.trim().slice(0, 1_000)

    return goalValidationOutputSchema.parse({
      isValid: true,
      normalizedGoal: goal,
      detectedDirection: project.direction,
      clarification: null,
      warnings: [
        "Использован базовый сценарий интервью: детали цели можно уточнить в ответах.",
      ],
      questions: [
        {
          id: "experience",
          text: "Какой опыт в выбранном направлении у вас уже есть?",
          type: "single_choice",
          required: true,
          options: ["Начинаю с нуля", "Знаю основы", "Есть небольшой опыт"],
        },
        {
          id: "hours",
          text: "Сколько часов в неделю вы готовы уделять обучению?",
          type: "number",
          required: true,
          options: null,
        },
        {
          id: "preferred_format",
          text: "Какой формат обучения будет для вас наиболее удобным?",
          type: "single_choice",
          required: true,
          options: ["Текст", "Видео", "Практика", "Смешанный формат"],
        },
        {
          id: "known_topics",
          text: "Какие темы, инструменты или технологии вы уже пробовали?",
          type: "text",
          required: false,
          options: null,
        },
      ],
    })
  }
}
