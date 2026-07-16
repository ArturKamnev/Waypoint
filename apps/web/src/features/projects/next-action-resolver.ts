import type { Roadmap, RoadmapNode } from "@learn2future/database"

import { learningProfileOutputSchema } from "../interviews/interview.schemas"

export type ProjectNextActionKind =
  | "continue_interview" | "prepare_profile" | "generate_route" | "review_route"
  | "accept_route" | "open_first_stage" | "continue_current_stage" | "retry_failed_generation"

export interface ProjectNextAction {
  kind: ProjectNextActionKind
  url: string
  label: string
  description: string
  available: boolean
  stageTitle?: string
  completedStages?: number
  totalStages?: number
}

function routeState(roadmap: Roadmap | null) {
  const metadata = roadmap?.generation_metadata
  return typeof metadata === "object" && metadata !== null && !Array.isArray(metadata)
    ? metadata.state
    : undefined
}

export function resolveProjectNextAction(projectId: string, interview: { status: string; learning_profile: unknown } | null, roadmap: Roadmap | null, nodes: readonly RoadmapNode[]): ProjectNextAction {
  const setupUrl = `/projects/${projectId}/setup`
  const roadmapUrl = `/projects/${projectId}/roadmap`
  if (!interview || interview.status === "pending" || interview.status === "questions_ready") return { kind: "continue_interview", url: setupUrl, label: "Продолжить настройку", description: "Ответьте на вопросы наставника, чтобы уточнить маршрут.", available: true }
  if (interview.status !== "completed" || !learningProfileOutputSchema.safeParse(interview.learning_profile).success) return { kind: "prepare_profile", url: setupUrl, label: "Подготовить учебный профиль", description: "Сохраняем ответы и готовим учебный профиль.", available: false }
  if (!roadmap) return { kind: "generate_route", url: roadmapUrl, label: "Подготовить маршрут", description: "Учебный профиль готов — можно подготовить маршрут.", available: true }
  if (routeState(roadmap) === "generating") return { kind: "generate_route", url: roadmapUrl, label: "Подготавливаем маршрут", description: "Маршрут уже готовится. Откройте его, чтобы увидеть результат.", available: false }
  if (routeState(roadmap) === "error") return { kind: "retry_failed_generation", url: roadmapUrl, label: "Повторить подготовку", description: "Ответы сохранены. Маршрут можно подготовить повторно.", available: true }
  if (roadmap.status === "draft") return { kind: "review_route", url: roadmapUrl, label: "Проверить маршрут", description: "Маршрут готов к просмотру перед подтверждением.", available: true }
  if (roadmap.status === "review") return { kind: "accept_route", url: roadmapUrl, label: "Подтвердить маршрут", description: "Подтвердите маршрут, чтобы открыть первый этап.", available: true }
  const current = nodes.find((node) => node.status === "in_progress") ?? nodes.find((node) => node.status === "available")
  const common = { ...(current ? { stageTitle: current.title } : {}), completedStages: nodes.filter((node) => node.status === "passed").length, totalStages: nodes.length }
  if (current?.status === "in_progress") return { kind: "continue_current_stage", url: `/projects/${projectId}/learn/${current.id}`, label: "Продолжить урок", description: "Продолжите текущий доступный этап.", available: true, ...common }
  if (current) return { kind: "open_first_stage", url: `/projects/${projectId}/learn/${current.id}`, label: "Начать обучение", description: "Первый доступный этап открыт.", available: true, ...common }
  return { kind: "continue_current_stage", url: roadmapUrl, label: "Открыть маршрут", description: "Все доступные этапы пройдены.", available: true, ...common }
}
