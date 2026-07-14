import type { RoadmapNode } from "@learn2future/database"

import { lessonOutputSchema, type LessonOutput } from "./lesson.schemas"

/** A short pedagogical lesson used only when every allowed AI attempt has failed. */
export class LessonFallbackFactory {
  static create(input: Pick<RoadmapNode, "title" | "description" | "learning_outcome"> & {
    previousTopics?: readonly Pick<RoadmapNode, "title">[]
  }): LessonOutput {
    const topic = input.title
    const previousTopics = input.previousTopics?.map((node) => node.title).slice(-3) ?? []
    return lessonOutputSchema.parse({
      title: topic,
      introduction: `Это базовый резервный материал по теме «${topic}». Он поможет сделать следующий небольшой шаг и сохранить темп обучения.`,
      learningObjectives: [
        `Понять цель темы «${topic}».`,
        `Применить основные идеи темы в простом примере.`,
      ],
      sections: [
        ...(previousTopics.length
          ? [{
              heading: "Связь с предыдущими темами",
              content: `Перед этой темой вы изучили: ${previousTopics.join(", ")}. Используйте эти знания как опору для нового шага.`,
            }]
          : []),
        {
          heading: "Цель темы",
          content: `${input.learning_outcome} Начните с одного понятного действия и сверяйте результат с целью темы.`,
        },
        {
          heading: "Основные понятия",
          content: `Тема «${topic}» связана с понятиями, последовательностью действий и проверкой результата. ${input.description} Запишите определения своими словами и выделите, что меняется после каждого шага.`,
        },
      ],
      examples: [
        {
          title: "Короткий пример",
          description: `Выберите простой случай из темы «${topic}», опишите исходные данные, выполните один шаг и объясните получившийся результат.`,
          code: null,
          language: null,
        },
      ],
      commonMistakes: [
        "Переходить к сложному примеру, не объяснив базовое понятие своими словами.",
        "Запоминать шаги без проверки, почему каждый из них нужен.",
      ],
      knowledgeCheck: [
        {
          id: "fallback-goal",
          question: `Какую задачу помогает решить тема «${topic}»?`,
          type: "free_text",
          options: null,
          expectedConcepts: ["цель темы", "практическое применение"],
        },
        {
          id: "fallback-example",
          question: `Приведите свой простой пример применения темы «${topic}».`,
          type: "free_text",
          options: null,
          expectedConcepts: ["пример", "объяснение результата"],
        },
      ],
      summary: `Вы определили цель темы «${topic}», разобрали основные понятия и подготовили простой пример. Теперь закрепите материал в практике.`,
    })
  }
}
