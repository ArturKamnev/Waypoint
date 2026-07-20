import type { RoadmapNode } from "@learn2future/database"
import type { Locale } from "@/i18n/config"

import { practiceTaskOutputSchema, type PracticeTaskOutput } from "./practice.schemas"

/** A universally applicable text task with an explicit, 100-point rubric. */
export class PracticeFallbackFactory {
  static create(
    input: Pick<RoadmapNode, "title" | "learning_outcome">,
    locale: Locale = "ru",
  ): PracticeTaskOutput {
    const topic = input.title
    if (locale === "en")
      return practiceTaskOutputSchema.parse({
        title: `Practice: ${topic}`,
        description: `A basic fallback task for “${topic}”.`,
        taskType: "long_answer",
        submissionTypes: ["text"],
        evaluationStrategy: "ai_only",
        difficulty: "beginner",
        instructions: `Explain “${topic}” in your own words, give one practical example, and name one common mistake. Connect it to: ${input.learning_outcome}`,
        requirements: [
          "Explain the topic in your own words.",
          "Give one practical example.",
          "Name one common mistake and how to avoid it.",
        ],
        starterContent: null,
        examples: ["Name the concept, describe an example, and finish with a short conclusion."],
        rubric: {
          criteria: [
            {
              id: "understanding",
              name: "Understanding",
              description: "The answer explains the key idea.",
              weight: 40,
              required: true,
              evidenceExpected: ["clear explanation"],
            },
            {
              id: "accuracy",
              name: "Accuracy",
              description: "The answer is factually accurate.",
              weight: 30,
              required: true,
              evidenceExpected: ["correct terms"],
            },
            {
              id: "example",
              name: "Example",
              description: "The example relates to the topic.",
              weight: 20,
              required: false,
              evidenceExpected: ["practical example"],
            },
            {
              id: "clarity",
              name: "Clarity",
              description: "The answer has a clear conclusion.",
              weight: 10,
              required: false,
              evidenceExpected: ["clear conclusion"],
            },
          ],
          passingScore: 60,
        },
        toolRequirements: [],
        objectiveConfig: null,
      })
    return practiceTaskOutputSchema.parse({
      title: `Практика: ${topic}`,
      description: `Базовое резервное задание по теме «${topic}». Оно проверяет понимание и умение связать тему с реальным примером.`,
      taskType: "long_answer",
      submissionTypes: ["text"],
      evaluationStrategy: "ai_only",
      difficulty: "beginner",
      instructions: `Объясните изученную тему «${topic}» своими словами. Приведите один практический пример. Назовите одну типичную ошибку и объясните, как её избежать. Свяжите ответ с целью темы: ${input.learning_outcome}`,
      requirements: [
        "Объясните тему своими словами.",
        "Приведите один практический пример.",
        "Назовите типичную ошибку и способ её избежать.",
      ],
      starterContent: null,
      examples: ["Сначала назовите понятие, затем опишите пример и сделайте короткий вывод."],
      rubric: {
        criteria: [
          {
            id: "understanding",
            name: "Понимание темы",
            description: "Ответ точно и своими словами объясняет ключевую идею темы.",
            weight: 40,
            required: true,
            evidenceExpected: ["объяснение понятия", "связь с целью темы"],
          },
          {
            id: "accuracy",
            name: "Фактическая точность",
            description: "Утверждения о теме не содержат фактических ошибок.",
            weight: 30,
            required: true,
            evidenceExpected: ["корректные термины", "точное объяснение"],
          },
          {
            id: "example",
            name: "Конкретный пример",
            description: "Пример относится к теме и показывает её практическое применение.",
            weight: 20,
            required: false,
            evidenceExpected: ["описание ситуации", "результат применения"],
          },
          {
            id: "clarity",
            name: "Ясность рассуждения",
            description: "Ответ структурирован и содержит понятный вывод.",
            weight: 10,
            required: false,
            evidenceExpected: ["последовательное объяснение", "краткий вывод"],
          },
        ],
        passingScore: 60,
      },
      toolRequirements: [],
      objectiveConfig: null,
    })
  }
}
