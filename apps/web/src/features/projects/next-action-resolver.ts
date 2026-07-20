import type { Roadmap, RoadmapNode } from "@learn2future/database"

import { learningProfileOutputSchema } from "../interviews/interview.schemas"
import type { Locale } from "@/i18n"
import { getLearnerMessages } from "@/i18n/learner"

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

export function resolveProjectNextAction(projectId: string, interview: { status: string; learning_profile: unknown } | null, roadmap: Roadmap | null, nodes: readonly RoadmapNode[], locale: Locale = "en"): ProjectNextAction {
  const setupUrl = `/projects/${projectId}/setup`
  const roadmapUrl = `/projects/${projectId}/roadmap`
  const copy = getLearnerMessages(locale).nextAction
  if (!interview || interview.status === "pending" || interview.status === "questions_ready") return { kind: "continue_interview", url: setupUrl, label: copy.continueInterviewLabel, description: copy.continueInterviewDescription, available: true }
  if (interview.status !== "completed" || !learningProfileOutputSchema.safeParse(interview.learning_profile).success) return { kind: "prepare_profile", url: setupUrl, label: copy.prepareProfileLabel, description: copy.prepareProfileDescription, available: false }
  if (!roadmap) return { kind: "generate_route", url: roadmapUrl, label: copy.generateRouteLabel, description: copy.generateRouteDescription, available: true }
  if (routeState(roadmap) === "generating") return { kind: "generate_route", url: roadmapUrl, label: copy.generatingRouteLabel, description: copy.generatingRouteDescription, available: false }
  if (routeState(roadmap) === "error") return { kind: "retry_failed_generation", url: roadmapUrl, label: copy.retryRouteLabel, description: copy.retryRouteDescription, available: true }
  if (roadmap.status === "draft") return { kind: "review_route", url: roadmapUrl, label: copy.reviewRouteLabel, description: copy.reviewRouteDescription, available: true }
  if (roadmap.status === "review") return { kind: "accept_route", url: roadmapUrl, label: copy.acceptRouteLabel, description: copy.acceptRouteDescription, available: true }
  const current = nodes.find((node) => node.status === "in_progress") ?? nodes.find((node) => node.status === "available")
  const common = { ...(current ? { stageTitle: current.title } : {}), completedStages: nodes.filter((node) => node.status === "passed").length, totalStages: nodes.length }
  if (current?.status === "in_progress") return { kind: "continue_current_stage", url: `/projects/${projectId}/learn/${current.id}`, label: copy.continueStageLabel, description: copy.continueStageDescription, available: true, ...common }
  if (current) return { kind: "open_first_stage", url: `/projects/${projectId}/learn/${current.id}`, label: copy.startStageLabel, description: copy.startStageDescription, available: true, ...common }
  return { kind: "continue_current_stage", url: roadmapUrl, label: copy.openRouteLabel, description: copy.openRouteDescription, available: true, ...common }
}
