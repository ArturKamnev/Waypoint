import type { RoadmapNode } from "@learn2future/database"

import { practiceTaskOutputSchema, type PracticeTaskOutput } from "./practice.schemas"

/** A universally applicable text task with an explicit, 100-point rubric. */
export class PracticeFallbackFactory {
  static create(input: Pick<RoadmapNode, "title" | "learning_outcome">): PracticeTaskOutput {
    const topic = input.title
    return practiceTaskOutputSchema.parse({
      title: `Практика: ${topic}`,
      description: `Базовое резервное задание по теме «${topic}». Оно проверяет понимание и умение связать тему с реальным примером.`,
      taskType: "long_answer",
      submissionTypes: ["text"],
      evaluationStrategy: "ai_only",
      difficulty: "beginner",
      instructions: `Объясните тему «${topic}» своими словами. Затем приведите один конкретный пример применения и разберите его: что происходит, почему это важно и какой результат получается. Свяжите ответ с целью темы: ${input.learning_outcome}`,
      requirements: [
        "Дайте понятное объяснение темы своими словами.",
        "Приведите один конкретный пример применения.",
        "Объясните результат примера и связь с целью темы.",
      ],
      starterContent: null,
      examples: ["Сначала назовите понятие, затем опишите пример и сделайте короткий вывод."],
      rubric: {
        criteria: [
          {
            id: "understanding",
            name: "Понимание темы",
            description: "Ответ точно и своими словами объясняет ключевую идею темы.",
            weight: 50,
            required: true,
            evidenceExpected: ["объяснение понятия", "связь с целью темы"],
          },
          {
            id: "example",
            name: "Конкретный пример",
            description: "Пример относится к теме и показывает её практическое применение.",
            weight: 30,
            required: false,
            evidenceExpected: ["описание ситуации", "результат применения"],
          },
          {
            id: "clarity",
            name: "Ясность рассуждения",
            description: "Ответ структурирован и содержит понятный вывод.",
            weight: 20,
            required: false,
            evidenceExpected: ["последовательное объяснение", "краткий вывод"],
          },
        ],
        passingScore: 60,
      },
      passingScore: 60,
      toolRequirements: [],
      objectiveConfig: null,
    })
  }
}
