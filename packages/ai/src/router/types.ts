import type { z } from "zod"

export const AI_TASK_TYPES = [
  "goal_validation",
  "interview_generation",
  "interview_summary",
  "roadmap_generation",
  "roadmap_review",
  "lesson_generation",
  "practice_generation",
  "answer_evaluation",
  "evaluation_review",
  "hint_generation",
] as const

export type AiTaskType = (typeof AI_TASK_TYPES)[number]

export type AiProviderName = string

export interface AiPromptMessage {
  role: "system" | "user" | "assistant"
  content: string
}

/** Prompts are constructed by task-specific server services and are never persisted by the router. */
export interface AiTaskInput {
  messages: readonly AiPromptMessage[]
}

export interface AiRouteCandidate {
  provider: AiProviderName
  model: string
}

export interface AiRoutingRule {
  primary: AiRouteCandidate
  fallback?: AiRouteCandidate | undefined
}

export type AiRoutingRules = Record<AiTaskType, AiRoutingRule>

export interface AiModelPrice {
  inputUsdPerMillionTokens: number
  outputUsdPerMillionTokens: number
}

export interface AiPricingConfig {
  pricingVersion: string
  models: Record<string, AiModelPrice>
}

export interface AiRouterLimits {
  enabled: boolean
  maxUserRequestsPerDay: number
  maxOutputTokens: number
  maxGlobalDailyBudgetUsd: number
  maxEstimatedRequestCostUsd: number
  timeoutMs: number
}

export interface AiRouterConfig {
  routingRules: AiRoutingRules
  pricing: AiPricingConfig
  limits: AiRouterLimits
}

export interface AiRouterExecuteInput<TSchema extends z.ZodType> {
  userId: string
  projectId?: string
  taskType: AiTaskType
  input: AiTaskInput
  outputSchema: TSchema
  requestId: string
}

export interface AiRouterResult<TSchema extends z.ZodType> {
  data: z.output<TSchema>
  provider: AiProviderName
  model: string
  inputTokens: number
  outputTokens: number
  estimatedCostUsd: number
  latencyMs: number
  requestId: string
}

export interface AiUsageSummary {
  requestCount: number
  estimatedCostUsd: number
}

export interface AiRequestLog {
  requestId: string
  userId: string
  projectId?: string
  taskType: AiTaskType
  provider: AiProviderName
  model: string
  status: "success" | "error"
  inputTokens: number
  outputTokens: number
  estimatedCostUsd: number
  latencyMs: number
  errorCode?: string
  pricingVersion: string
  createdAt: Date
}

export interface AiUsageStore {
  hasRequest(requestId: string): Promise<boolean>
  getUserDailyUsage(userId: string, dayStart: Date): Promise<AiUsageSummary>
  getGlobalDailyUsage(dayStart: Date): Promise<AiUsageSummary>
  record(request: AiRequestLog): Promise<void>
}
