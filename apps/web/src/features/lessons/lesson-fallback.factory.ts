import type { RoadmapNode } from "@learn2future/database"
import type { Locale } from "@/i18n/config"

import { lessonOutputSchema, type LessonOutput } from "./lesson.schemas"

/** A short pedagogical lesson used only when every allowed AI attempt has failed. */
export class LessonFallbackFactory {
  static create(
    input: Pick<RoadmapNode, "title" | "description" | "learning_outcome"> & {
      previousTopics?: readonly Pick<RoadmapNode, "title">[]
    },
    locale: Locale = "ru",
  ): LessonOutput {
    const topic = input.title
    if (locale === "en")
      return lessonOutputSchema.parse({
        title: topic,
        introduction: `This is a concise fallback lesson for “${topic}”.`,
        learningObjectives: [
          `Understand the goal of “${topic}”.`,
          "Apply one key idea in a simple example.",
        ],
        sections: [
          {
            heading: "Topic goal",
            content: `${input.learning_outcome} Start with one clear action and compare the result with the goal.`,
          },
          {
            heading: "Core idea",
            content: `Describe the main idea of “${topic}” in your own words, then connect it to one practical situation you can check yourself.`,
          },
        ],
        examples: [
          {
            title: "Short example",
            description: `Choose a simple case for “${topic}” and explain one step.`,
            code: null,
            language: null,
          },
        ],
        commonMistakes: [
          "Moving on before checking the basic idea.",
          "Memorising steps without understanding why they work.",
        ],
        knowledgeCheck: [
          {
            id: "fallback-goal",
            question: `What problem does “${topic}” help solve?`,
            type: "free_text",
            options: null,
            expectedConcepts: ["topic goal", "practical application"],
          },
          {
            id: "fallback-example",
            question: `Which simple example would help you practise “${topic}” today?`,
            type: "free_text",
            options: null,
            expectedConcepts: ["example", "practical step"],
          },
        ],
        summary: `You defined the goal of “${topic}” and prepared a simple example to practise.`,
      })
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
          ? [
              {
                heading: "Связь с предыдущими темами",
                content: `Перед этой темой вы изучили: ${previousTopics.join(", ")}. Используйте эти знания как опору для нового шага.`,
              },
            ]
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
