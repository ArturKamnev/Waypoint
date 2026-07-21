import { z } from "zod"

import {
  AI_TASK_TYPES,
  type AiPricingConfig,
  type AiRouterConfig,
  type AiRoutingRules,
  type AiTaskType,
} from "../router/types"

export const OPENROUTER_FREE_MODEL = "openrouter/free"
export const DEFAULT_OPENROUTER_ROADMAP_PRIMARY_MODEL = "nvidia/nemotron-3-super-120b-a12b:free"
/** Text-only reserve. It is deliberately never included in structured routes. */
export const DEFAULT_OPENROUTER_TEXT_MODEL = "tencent/hunyuan-a13b-instruct:free"
/** Build Week has one paid OpenRouter model; task builders never select it directly. */
export const BUILD_WEEK_OPENROUTER_MODEL = "openai/gpt-5.6-luna"
/**
 * Build Week is intentionally a single, pre-approved model route. Keep the
 * fallback environment path aligned with its published registry entry so a
 * Preview deployment does not depend on the public model catalogue before it
 * can make the one allowed request.
 */
const BUILD_WEEK_LUNA_CAPABILITIES = ["text", "structured_output", "production_allowed"] as const
const BUILD_WEEK_TASK_OUTPUT_LIMITS = {
  goal_validation: 450,
  interview_generation: 700,
  interview_summary: 700,
  roadmap_generation: 1200,
  roadmap_review: 700,
  lesson_generation: 1500,
  practice_generation: 900,
  answer_evaluation: 700,
  evaluation_review: 700,
  hint_generation: 400,
} as const satisfies Partial<Record<AiTaskType, number>>

const openRouterFreePricing: AiPricingConfig = {
  pricingVersion: "openrouter-free-2026-07",
  models: {
    [`openrouter:${OPENROUTER_FREE_MODEL}`]: {
      inputUsdPerMillionTokens: 0,
      outputUsdPerMillionTokens: 0,
    },
    [`openrouter:${DEFAULT_OPENROUTER_ROADMAP_PRIMARY_MODEL}`]: {
      inputUsdPerMillionTokens: 0,
      outputUsdPerMillionTokens: 0,
    },
  },
}

function createFreeAlphaRoutingRules(
  primaryModel: string,
  textModel: string,
  freeRouterModel: string,
): AiRoutingRules {
  const structuredTaskTypes = new Set<AiTaskType>([
    "goal_validation",
    "interview_generation",
    "interview_summary",
    "roadmap_generation",
    "roadmap_review",
    "lesson_generation",
    "practice_generation",
    "answer_evaluation",
    "evaluation_review",
  ])
  return Object.fromEntries(
    AI_TASK_TYPES.map((taskType) => [
      taskType,
      structuredTaskTypes.has(taskType)
        ? {
            // Both candidates are capability-checked exact endpoints before a request.
            primary: { provider: "openrouter", model: primaryModel },
            fallback: { provider: "openrouter", model: freeRouterModel },
          }
        : {
            primary: { provider: "openrouter", model: textModel },
            fallback: { provider: "openrouter", model: freeRouterModel },
          },
    ]),
  ) as AiRoutingRules
}

function createBuildWeekRoutingRules(): AiRoutingRules {
  return Object.fromEntries(
    AI_TASK_TYPES.map((taskType) => [
      taskType,
      {
        primary: {
          provider: "openrouter",
          model: BUILD_WEEK_OPENROUTER_MODEL,
          registeredCapabilities: BUILD_WEEK_LUNA_CAPABILITIES,
          supportsStructuredOutput: true,
          healthStatus: "healthy",
          usageScope: "production",
        },
      },
    ]),
  ) as unknown as AiRoutingRules
}

const routeCandidateSchema = z.object({
  provider: z.string().min(1),
  model: z.string().min(1),
})

const routingRuleSchema = z.object({
  primary: routeCandidateSchema,
  fallback: routeCandidateSchema.optional(),
  fallbacks: z.array(routeCandidateSchema).min(1).max(2).optional(),
})

const routingRulesSchema = z
  .object({
    goal_validation: routingRuleSchema,
    interview_generation: routingRuleSchema,
    interview_summary: routingRuleSchema,
    roadmap_generation: routingRuleSchema,
    roadmap_review: routingRuleSchema,
    lesson_generation: routingRuleSchema,
    practice_generation: routingRuleSchema,
    answer_evaluation: routingRuleSchema,
    evaluation_review: routingRuleSchema,
    hint_generation: routingRuleSchema,
  })
  .strict()

const pricingSchema = z.object({
  pricingVersion: z.string().min(1),
  models: z.record(
    z.string().min(1),
    z.object({
      inputUsdPerMillionTokens: z.number().nonnegative(),
      outputUsdPerMillionTokens: z.number().nonnegative(),
    }),
  ),
})

function jsonEnvironmentValue<TSchema extends z.ZodType>(schema: TSchema) {
  return z
    .string()
    .min(1)
    .transform((value, context) => {
      try {
        return JSON.parse(value) as unknown
      } catch {
        context.addIssue({ code: "custom", message: "Expected valid JSON." })
        return z.NEVER
      }
    })
    .pipe(schema)
}

/** Deployment platforms can retain an empty secret entry; treat it as absent, not as a key. */
const optionalSecretSchema = z.preprocess(
  (value) => (typeof value === "string" && !value.trim() ? undefined : value),
  z.string().min(1).optional(),
)

const aiEnvironmentSchema = z
  .object({
    /** V2 is opt-in; its published snapshot is read only after migration and preview smoke. */
    AI_CONTROL_PLANE_V2: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    /** Temporary, server-only single-model routing guard for OpenAI Build Week. */
    AI_BUILD_WEEK_MODE: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    /** Prevents a free-only policy from being combined with the paid Build Week route. */
    AI_FREE_ONLY: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    AI_PROVIDER_MODE: z.enum(["standard", "openrouter_free"]).default("standard"),
    AI_RELIABILITY_MODE: z.enum(["stable", "free_alpha"]).optional(),
    OPENROUTER_ROADMAP_PRIMARY_MODEL: z
      .string()
      .min(1)
      .default(DEFAULT_OPENROUTER_ROADMAP_PRIMARY_MODEL),
    OPENROUTER_FREE_SECONDARY_MODEL: z.string().min(1).default(DEFAULT_OPENROUTER_TEXT_MODEL),
    OPENROUTER_FREE_ROUTER_MODEL: z.string().min(1).default(OPENROUTER_FREE_MODEL),
    AI_ENABLED: z
      .enum(["true", "false"])
      .default("true")
      .transform((value) => value === "true"),
    AI_KILL_SWITCH: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    AI_MAX_USER_REQUESTS_PER_DAY: z.coerce.number().int().positive().default(20),
    AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().positive().default(1_500),
    AI_MAX_GLOBAL_DAILY_BUDGET_USD: z.coerce.number().positive().default(25),
    AI_MAX_ESTIMATED_REQUEST_COST_USD: z.coerce.number().positive().default(0.25),
    AI_TIMEOUT_MS: z.coerce.number().int().positive().max(120_000).default(30_000),
    AI_ROUTING_RULES: jsonEnvironmentValue(routingRulesSchema).optional(),
    AI_MODEL_PRICING: jsonEnvironmentValue(pricingSchema).optional(),
    OPENAI_API_KEY: optionalSecretSchema,
    /** Official OpenAI is a supplemental connection; OpenRouter remains independent. */
    OPENAI_DIRECT_ENABLED: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    OPENROUTER_API_KEY: optionalSecretSchema,
    OPENROUTER_ENABLED: z
      .enum(["true", "false"])
      .default("true")
      .transform((value) => value === "true"),
  })
  .superRefine((environment, context) => {
    if (environment.AI_BUILD_WEEK_MODE && environment.AI_FREE_ONLY) {
      context.addIssue({
        code: "custom",
        path: ["AI_FREE_ONLY"],
        message: "AI_FREE_ONLY must be false while AI_BUILD_WEEK_MODE is enabled.",
      })
    }
    const reliabilityMode =
      environment.AI_RELIABILITY_MODE ??
      (environment.AI_PROVIDER_MODE === "openrouter_free" ? "free_alpha" : "stable")
    if (reliabilityMode !== "stable") return

    if (!environment.AI_ROUTING_RULES) {
      context.addIssue({
        code: "custom",
        path: ["AI_ROUTING_RULES"],
        message: "AI_ROUTING_RULES is required in standard provider mode.",
      })
    }
    if (!environment.AI_MODEL_PRICING) {
      context.addIssue({
        code: "custom",
        path: ["AI_MODEL_PRICING"],
        message: "AI_MODEL_PRICING is required in standard provider mode.",
      })
    }
  })

export type AiEnvironment = z.infer<typeof aiEnvironmentSchema>

export function parseAiEnvironment(input: unknown): AiEnvironment {
  return aiEnvironmentSchema.parse(input)
}

export function safeParseAiEnvironment(input: unknown) {
  return aiEnvironmentSchema.safeParse(input)
}

export function createAiRouterConfig(environment: AiEnvironment): AiRouterConfig {
  const reliabilityMode =
    environment.AI_RELIABILITY_MODE ??
    (environment.AI_PROVIDER_MODE === "openrouter_free" ? "free_alpha" : "stable")
  const isFreeAlpha = reliabilityMode === "free_alpha"
  const freePrimary =
    environment.OPENROUTER_ROADMAP_PRIMARY_MODEL === OPENROUTER_FREE_MODEL
      ? DEFAULT_OPENROUTER_ROADMAP_PRIMARY_MODEL
      : environment.OPENROUTER_ROADMAP_PRIMARY_MODEL
  const freeTextModel =
    environment.OPENROUTER_FREE_SECONDARY_MODEL === OPENROUTER_FREE_MODEL
      ? DEFAULT_OPENROUTER_TEXT_MODEL
      : environment.OPENROUTER_FREE_SECONDARY_MODEL

  return {
    routingRules: environment.AI_BUILD_WEEK_MODE
      ? createBuildWeekRoutingRules()
      : isFreeAlpha
      ? createFreeAlphaRoutingRules(
          freePrimary,
          freeTextModel,
          environment.OPENROUTER_FREE_ROUTER_MODEL,
        )
      : environment.AI_ROUTING_RULES!,
    pricing: isFreeAlpha ? openRouterFreePricing : environment.AI_MODEL_PRICING!,
    limits: {
      enabled: environment.AI_ENABLED && !environment.AI_KILL_SWITCH,
      maxUserRequestsPerDay: environment.AI_MAX_USER_REQUESTS_PER_DAY,
      maxOutputTokens: environment.AI_MAX_OUTPUT_TOKENS,
      maxGlobalDailyBudgetUsd: environment.AI_MAX_GLOBAL_DAILY_BUDGET_USD,
      maxEstimatedRequestCostUsd: environment.AI_MAX_ESTIMATED_REQUEST_COST_USD,
      timeoutMs: environment.AI_TIMEOUT_MS,
      taskTimeoutMs: {
        goal_validation: 25_000,
        interview_generation: 30_000,
        interview_summary: 30_000,
        roadmap_generation: 55_000,
        roadmap_review: 45_000,
        lesson_generation: 55_000,
        practice_generation: 40_000,
        answer_evaluation: 40_000,
        evaluation_review: 40_000,
        hint_generation: 25_000,
      },
      circuitBreakerEnabled: true,
    },
    reliabilityMode,
    responseHealingEnabled: !environment.AI_BUILD_WEEK_MODE,
    ...(environment.AI_BUILD_WEEK_MODE ? { taskOutputLimits: BUILD_WEEK_TASK_OUTPUT_LIMITS } : {}),
  }
}

export { AI_TASK_TYPES }
