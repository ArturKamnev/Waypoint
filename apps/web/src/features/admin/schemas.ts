import { z } from "zod"

const AI_TASK_TYPES = [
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

export const adminRoleSchema = z.enum(["user", "admin", "superadmin"])
export const adminDangerConfirmationSchema = z.object({
  reason: z.string().trim().min(3).max(500),
  confirmation: z.string().trim().min(1).max(320),
})

const routeCandidateSchema = z.object({
  provider: z.string().trim().min(1),
  model: z.string().trim().min(1),
})
const registeredModelSchema = routeCandidateSchema.extend({
  databaseId: z.uuid(),
  capabilities: z.array(z.enum(["text", "structured_output", "tools", "reasoning", "russian", "production_allowed"])),
  supportsStructuredOutput: z.boolean(),
  healthStatus: z.string(),
  usageScope: z.string(),
})
const routingRuleSchema = z.object({
  primary: routeCandidateSchema,
  fallback: routeCandidateSchema.optional(),
  fallbacks: z.array(routeCandidateSchema).max(2).optional(),
})

const taskSettingsSchema = z.object({
  enabled: z.boolean().default(true),
  timeoutMs: z.number().int().min(1_000).max(120_000),
  maxOutputTokens: z.number().int().min(64).max(16_000),
  maxAttempts: z.number().int().min(1).max(3),
  repairEnabled: z.boolean(),
  deterministicFallbackEnabled: z.boolean(),
  strictJsonSchema: z.boolean(),
})

export const aiRuntimeConfigSchema = z
  .object({
    enabled: z.boolean(),
    mode: z.enum(["stable", "free_alpha"]),
    defaultProvider: z.string().trim().min(1),
    routingRules: z.object(
      Object.fromEntries(AI_TASK_TYPES.map((taskType) => [taskType, routingRuleSchema])),
    ),
    textModelPool: z.array(routeCandidateSchema).max(10).default([]),
    structuredModelPool: z.array(routeCandidateSchema).max(10).default([]),
    modelRegistry: z.array(registeredModelSchema).max(100).default([]),
    cacheInvalidatedAt: z.string().min(1).max(80).optional(),
    maxAttempts: z.number().int().min(1).max(3),
    repairEnabled: z.boolean(),
    deterministicFallbackEnabled: z.boolean(),
    taskTimeoutMs: z.record(z.string(), z.number().int().min(1_000).max(120_000)),
    maxOutputTokens: z.number().int().min(64).max(16_000),
    dailyUserLimit: z.number().int().min(1).max(10_000),
    globalDailyBudgetUsd: z.number().positive().max(1_000_000),
    circuitBreaker: z.object({
      failureThreshold: z.number().int().min(1).max(10),
      cooldownSeconds: z.number().int().min(30).max(3_600),
    }),
    confidenceThreshold: z.number().min(0).max(1),
    secondaryReviewThreshold: z.number().min(0).max(1),
    russianResponseRequired: z.literal(true),
    capabilityRegistryCacheSeconds: z.number().int().min(60).max(3_600),
    taskSettings: z.record(z.string(), taskSettingsSchema).default({}),
    roleLimits: z
      .object({
        user: z.number().int().min(1).max(10_000),
        alpha: z.number().int().min(1).max(10_000),
        admin: z.number().int().min(1).max(10_000),
        adminTest: z.number().int().min(1).max(1_000),
      })
      .default({ user: 20, alpha: 40, admin: 100, adminTest: 10 }),
    budgets: z
      .object({
        dailyUsd: z.number().positive().max(1_000_000),
        monthlyUsd: z.number().positive().max(10_000_000),
        warningPercent: z.number().int().min(1).max(100),
        hardStop: z.boolean(),
        freeOnlyAfterWarning: z.boolean(),
        deterministicFallbackAfterStop: z.boolean(),
        maxRequestUsd: z.number().positive().max(1_000),
        maxUserDailyUsd: z.number().positive().max(10_000),
        maxProjectDailyUsd: z.number().positive().max(10_000),
      })
      .default({
        dailyUsd: 25,
        monthlyUsd: 750,
        warningPercent: 80,
        hardStop: true,
        freeOnlyAfterWarning: false,
        deterministicFallbackAfterStop: true,
        maxRequestUsd: 0.25,
        maxUserDailyUsd: 2,
        maxProjectDailyUsd: 5,
      }),
    reliability: z
      .object({
        circuitBreakerEnabled: z.boolean(),
        windowSeconds: z.number().int().min(30).max(3_600),
        autoRecover: z.boolean(),
        responseHealingEnabled: z.boolean(),
      })
      .default({
        circuitBreakerEnabled: true,
        windowSeconds: 600,
        autoRecover: true,
        responseHealingEnabled: true,
      }),
    evaluation: z
      .object({
        defaultPassingScore: z.number().int().min(0).max(100),
        requiredCriteriaMandatory: z.boolean(),
        maxReviewAttempts: z.number().int().min(0).max(3),
        objectiveToolsEnabled: z.boolean(),
      })
      .default({
        defaultPassingScore: 70,
        requiredCriteriaMandatory: true,
        maxReviewAttempts: 1,
        objectiveToolsEnabled: true,
      }),
  })
  .strict()

export type AiRuntimeConfigInput = z.infer<typeof aiRuntimeConfigSchema>

export const adminProfileUpdateSchema = z.object({
  userId: z.uuid(),
  displayName: z.string().trim().min(1).max(80).nullable(),
  language: z.enum(["ru", "en"]),
  timezone: z.string().trim().min(1).max(100).nullable(),
})

export const adminUserSettingsSchema = z.object({
  userId: z.uuid(),
  alphaAccess: z.boolean(),
  plan: z.enum(["free", "alpha", "pro"]),
  dailyAiLimit: z.number().int().min(1).max(10_000).nullable(),
})
