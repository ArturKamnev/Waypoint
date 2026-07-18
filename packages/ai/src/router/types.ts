import type { z } from "zod"
import type { AiModelCapability } from "../capabilities"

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
  structuredOutput?: {
    name: string
    schema: Record<string, unknown>
    strict: true
  }
  requireParameters?: boolean
  responseHealing?: boolean
  maxOutputTokens?: number
}

export interface AiStructuredOutputRepair {
  buildInput(invalidOutput: unknown, issuePaths: readonly string[]): AiTaskInput
}

/** Domain rules run only after the provider JSON has passed the Zod transport contract. */
export interface AiDomainValidator<TSchema extends z.ZodType> {
  validate(data: z.output<TSchema>): readonly string[]
}

export interface AiRouteCandidate {
  provider: AiProviderName
  model: string
  /** Immutable metadata from a published Control Plane V2 snapshot. */
  modelDatabaseId?: string
  registeredCapabilities?: readonly AiModelCapability[]
  supportsStructuredOutput?: boolean
  healthStatus?: string
  usageScope?: string
}

export interface AiRoutingRule {
  primary: AiRouteCandidate
  fallback?: AiRouteCandidate | undefined
  /** Ordered server-side candidates. The router never calls more than three per operation. */
  fallbacks?: readonly AiRouteCandidate[] | undefined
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
  taskTimeoutMs: Partial<Record<AiTaskType, number>>
  circuitBreakerEnabled?: boolean
}

export interface AiRouterConfig {
  routingRules: AiRoutingRules
  pricing: AiPricingConfig
  limits: AiRouterLimits
  reliabilityMode: "stable" | "free_alpha"
  configVersion?: string
  structuredModelPool?: readonly AiRouteCandidate[]
}

export type AiModelPool = "structured" | "text"

export interface AiRouterExecuteInput<TSchema extends z.ZodType> {
  userId: string
  projectId?: string
  taskType: AiTaskType
  input: AiTaskInput
  outputSchema: TSchema
  requestId: string
  promptVersion?: string
  schemaVersion?: string
  /** One bounded retry for a truncated initial structured-output response. */
  compactRetryInput?: AiTaskInput
  /** One bounded repair for JSON that parses but fails the output contract. */
  repair?: AiStructuredOutputRepair
  /** Non-sensitive structural fields for production validation diagnostics. */
  validationDiagnostics?: (output: unknown) => Record<string, unknown>
  domainValidator?: AiDomainValidator<TSchema>
  /** Learner-facing structured output must pass this check before persistence. */
  languageValidator?: (data: z.output<TSchema>) => boolean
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
  repairAttempted: boolean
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
  requestedModel: string
  actualModel?: string
  finishReason?: string | null
  httpStatus?: number | null
  schemaVersion?: string
  promptVersion?: string
  repairAttempted: boolean
  status: "success" | "error"
  inputTokens: number
  outputTokens: number
  estimatedCostUsd: number
  latencyMs: number
  errorCode?: string
  pricingVersion: string
  createdAt: Date
  completedAt: Date
}

export interface AiUsageStore {
  hasRequest(requestId: string): Promise<boolean>
  getUserDailyUsage(userId: string, dayStart: Date): Promise<AiUsageSummary>
  getGlobalDailyUsage(dayStart: Date): Promise<AiUsageSummary>
  record(request: AiRequestLog): Promise<void>
}
