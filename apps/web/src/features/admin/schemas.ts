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
const routingRuleSchema = z.object({
  primary: routeCandidateSchema,
  fallback: routeCandidateSchema.optional(),
  fallbacks: z.array(routeCandidateSchema).max(2).optional(),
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
