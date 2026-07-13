import { z } from "zod"

import {
  AI_TASK_TYPES,
  type AiPricingConfig,
  type AiRouterConfig,
  type AiRoutingRules,
  type AiTaskType,
} from "../router/types"

export const OPENROUTER_FREE_MODEL = "openrouter/free"
export const DEFAULT_OPENROUTER_ROADMAP_PRIMARY_MODEL = "tencent/hy3:free"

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

function createOpenRouterFreeRoutingRules(roadmapPrimaryModel: string, freeRouterModel: string): AiRoutingRules {
  const structuredTaskTypes = new Set<AiTaskType>([
    "roadmap_generation",
    "lesson_generation",
    "practice_generation",
    "answer_evaluation",
  ])
  const structuredPrimaryModel =
    roadmapPrimaryModel === OPENROUTER_FREE_MODEL || roadmapPrimaryModel === freeRouterModel
      ? DEFAULT_OPENROUTER_ROADMAP_PRIMARY_MODEL
      : roadmapPrimaryModel
  return Object.fromEntries(
    AI_TASK_TYPES.map((taskType) => [
      taskType,
      structuredTaskTypes.has(taskType)
        ? {
            primary: { provider: "openrouter", model: structuredPrimaryModel },
            fallback: { provider: "openrouter", model: freeRouterModel },
          }
        : {
            primary: { provider: "openrouter", model: freeRouterModel },
            // The OpenRouter Free Models Router selects an available free model per request.
            // Retrying it as the fallback gives the operation another independently routed model.
            fallback: { provider: "openrouter", model: freeRouterModel },
          },
    ]),
  ) as AiRoutingRules
}

const routeCandidateSchema = z.object({
  provider: z.string().min(1),
  model: z.string().min(1),
})

const routingRuleSchema = z.object({
  primary: routeCandidateSchema,
  fallback: routeCandidateSchema.optional(),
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

const aiEnvironmentSchema = z.object({
  AI_PROVIDER_MODE: z.enum(["standard", "openrouter_free"]).default("standard"),
  OPENROUTER_ROADMAP_PRIMARY_MODEL: z.string().min(1).default(DEFAULT_OPENROUTER_ROADMAP_PRIMARY_MODEL),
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
  OPENAI_API_KEY: z.string().min(1).optional(),
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  OPENROUTER_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
}).superRefine((environment, context) => {
  if (environment.AI_PROVIDER_MODE !== "standard") return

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
  const isOpenRouterFreeMode = environment.AI_PROVIDER_MODE === "openrouter_free"

  return {
    routingRules: isOpenRouterFreeMode
      ? createOpenRouterFreeRoutingRules(environment.OPENROUTER_ROADMAP_PRIMARY_MODEL, environment.OPENROUTER_FREE_ROUTER_MODEL)
      : environment.AI_ROUTING_RULES!,
    pricing: isOpenRouterFreeMode ? openRouterFreePricing : environment.AI_MODEL_PRICING!,
    limits: {
      enabled: environment.AI_ENABLED && !environment.AI_KILL_SWITCH,
      maxUserRequestsPerDay: environment.AI_MAX_USER_REQUESTS_PER_DAY,
      maxOutputTokens: environment.AI_MAX_OUTPUT_TOKENS,
      maxGlobalDailyBudgetUsd: environment.AI_MAX_GLOBAL_DAILY_BUDGET_USD,
      maxEstimatedRequestCostUsd: environment.AI_MAX_ESTIMATED_REQUEST_COST_USD,
      timeoutMs: environment.AI_TIMEOUT_MS,
    },
  }
}

export { AI_TASK_TYPES }
