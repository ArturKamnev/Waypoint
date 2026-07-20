import type { LearningProject } from "@learn2future/database"
import type { Locale } from "@/i18n/config"

import type { LearningProfileOutput } from "../interviews/interview.schemas"
import { roadmapGenerationOutputSchema, type RoadmapGenerationOutput } from "./roadmap.schemas"

type FallbackTrack = "python" | "python_backend" | "web_development" | "theory"

const TRACKS: Record<FallbackTrack, { title: string; topics: readonly string[] }> = {
  python: {
    title: "Python с нуля",
    topics: [
      "Знакомство с Python",
      "Переменные и типы данных",
      "Условия и логика",
      "Циклы и повторение действий",
      "Функции",
      "Коллекции данных",
      "Работа с файлами",
      "Мини-проект на Python",
    ],
  },
  python_backend: {
    title: "Python Backend",
    topics: [
      "Основы Python для backend",
      "Как работает HTTP",
      "Знакомство с FastAPI",
      "Маршруты и запросы API",
      "Базы данных",
      "Создание REST API",
      "Аутентификация и безопасность",
      "Backend-проект",
    ],
  },
  web_development: {
    title: "Web-разработка",
    topics: [
      "Как работает веб",
      "Основы HTML",
      "Основы CSS",
      "Основы JavaScript",
      "DOM и формы",
      "HTTP и работа с API",
      "Интерфейс на React",
      "Веб-проект",
    ],
  },
  theory: {
    title: "Базовый теоретический предмет",
    topics: [
      "Цель и основные понятия",
      "Базовые термины",
      "Ключевые процессы",
      "Причины и следствия",
      "Примеры применения",
      "Практика анализа",
      "Повторение материала",
      "Итоговая работа",
    ],
  },
}

/** A compact editable plan that never depends on a model response. */
export class RoadmapFallbackFactory {
  static create(
    input: {
      project: Pick<LearningProject, "direction" | "weekly_hours">
      profile: Pick<LearningProfileOutput, "goal" | "direction" | "currentLevel" | "weeklyHours">
    },
    locale: Locale = "ru",
  ): RoadmapGenerationOutput {
    if (locale === "en") {
      const topics = [
        "Foundations",
        "Core concepts",
        "Guided examples",
        "Practice patterns",
        "Applied skills",
        "Knowledge check",
        "Small project",
        "Review and next steps",
      ]
      const nodes = topics.map((title, index) => ({
        temporaryId: `fallback-${index + 1}`,
        title,
        description: `A practical step for ${title}.`,
        learningOutcome: `Explain and apply the essentials of ${title}.`,
        difficulty: index < 3 ? "beginner" : index < 6 ? "intermediate" : "advanced",
        estimatedMinutes: 75,
        type:
          index === 0
            ? "foundation"
            : index === 5
              ? "checkpoint"
              : index === 6
                ? "project"
                : index === 4
                  ? "practice"
                  : "theory",
        orderIndex: index,
      }))
      return roadmapGenerationOutputSchema.parse({
        title: "Basic learning route",
        description: `An editable fallback route for “${input.profile.goal}”.`.slice(0, 600),
        estimatedWeeks: 6,
        nodes,
        edges: nodes
          .slice(1)
          .map((node, index) => ({
            sourceTemporaryId: nodes[index]!.temporaryId,
            targetTemporaryId: node.temporaryId,
            type: "required",
          })),
      })
    }
    const track = getTrack(input.profile.direction || input.project.direction)
    const config = TRACKS[track]
    const minutes = input.profile.currentLevel === "beginner" ? 90 : 75
    const estimatedWeeks = Math.max(
      4,
      Math.min(
        12,
        Math.ceil((config.topics.length * minutes) / Math.max(input.profile.weeklyHours, 1) / 60),
      ),
    )
    const nodes = config.topics.map((title, index) => ({
      temporaryId: `fallback-${index + 1}`,
      title,
      description: `Базовый шаг по теме «${title}» с короткой теорией и самостоятельной практикой.`,
      learningOutcome: `Объяснять основы темы «${title}» и применять их в простом примере.`,
      difficulty: index < 3 ? "beginner" : index < 6 ? "intermediate" : "advanced",
      estimatedMinutes: minutes,
      type:
        index === 0
          ? "foundation"
          : index === 5
            ? "practice"
            : index === 6
              ? "checkpoint"
              : index === 7
                ? "project"
                : "theory",
      orderIndex: index,
    }))
    const edges = nodes.slice(1).map((node, index) => ({
      sourceTemporaryId: nodes[index]?.temporaryId ?? "fallback-0",
      targetTemporaryId: node.temporaryId,
      type: "required" as const,
    }))

    return roadmapGenerationOutputSchema.parse({
      title: `Базовый план: ${config.title}`,
      description:
        `Базовый резервный план для цели «${input.profile.goal}». Его можно свободно редактировать перед принятием.`.slice(
          0,
          600,
        ),
      estimatedWeeks,
      nodes,
      edges,
    })
  }
}

function getTrack(direction: string): FallbackTrack {
  if (direction === "python") return "python"
  if (direction === "python_backend") return "python_backend"
  if (direction === "web_development") return "web_development"
  return "theory"
}
