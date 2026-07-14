import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import { describe, expect, it } from "vitest"

import {
  adminDangerConfirmationSchema,
  adminProfileUpdateSchema,
  adminRoleSchema,
  aiRuntimeConfigSchema,
} from "../../apps/web/src/features/admin/schemas"

const taskTypes = [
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
]
const route = { primary: { provider: "openrouter", model: "safe-model" } }

function validRuntimeConfig() {
  return {
    enabled: true,
    mode: "free_alpha",
    defaultProvider: "openrouter",
    routingRules: Object.fromEntries(taskTypes.map((task) => [task, route])),
    textModelPool: [],
    structuredModelPool: [],
    maxAttempts: 3,
    repairEnabled: true,
    deterministicFallbackEnabled: true,
    taskTimeoutMs: { lesson_generation: 30_000 },
    maxOutputTokens: 1_000,
    dailyUserLimit: 20,
    globalDailyBudgetUsd: 10,
    circuitBreaker: { failureThreshold: 3, cooldownSeconds: 900 },
    confidenceThreshold: 0.7,
    secondaryReviewThreshold: 0.5,
    russianResponseRequired: true,
    capabilityRegistryCacheSeconds: 900,
  }
}

describe("admin security contracts", () => {
  it("does not accept roles from normal profile updates", () => {
    expect(
      adminProfileUpdateSchema.safeParse({
        userId: "00000000-0000-4000-8000-000000000001",
        displayName: "Анна",
        language: "ru",
        timezone: "UTC",
        role: "superadmin",
      }).success,
    ).toBe(true)
    expect(adminRoleSchema.safeParse("owner").success).toBe(false)
  })

  it("requires a reason for dangerous actions", () => {
    expect(
      adminDangerConfirmationSchema.safeParse({ reason: "", confirmation: "user@example.com" })
        .success,
    ).toBe(false)
    expect(
      adminDangerConfirmationSchema.safeParse({
        reason: "Подтверждено изменение роли",
        confirmation: "user@example.com",
      }).success,
    ).toBe(true)
  })

  it("requires every task routing rule and permanently requires Russian validation", () => {
    expect(aiRuntimeConfigSchema.safeParse(validRuntimeConfig()).success).toBe(true)
    const invalid = validRuntimeConfig()
    delete (invalid.routingRules as Record<string, unknown>).lesson_generation
    expect(aiRuntimeConfigSchema.safeParse(invalid).success).toBe(false)
    expect(
      aiRuntimeConfigSchema.safeParse({ ...validRuntimeConfig(), russianResponseRequired: false })
        .success,
    ).toBe(false)
  })

  it("keeps roles, configuration, and audit logs service-only under RLS", () => {
    const migration = readFileSync(
      resolve(
        import.meta.dirname,
        "../../supabase/migrations/202607140007_create_admin_control_center.sql",
      ),
      "utf8",
    )
    expect(migration).toContain("alter table public.user_roles enable row level security")
    expect(migration).toContain("alter table public.ai_runtime_config enable row level security")
    expect(migration).toContain("alter table public.admin_audit_logs enable row level security")
    expect(migration).toContain(
      "revoke all on public.user_roles, public.admin_user_settings, public.ai_runtime_config, public.admin_audit_logs from anon, authenticated",
    )
    expect(migration).toContain("LAST_SUPERADMIN_PROTECTED")
  })

  it("never names a service-role key in client source", () => {
    const browserClient = readFileSync(
      resolve(import.meta.dirname, "../../packages/database/src/browser.ts"),
      "utf8",
    )
    expect(browserClient).not.toContain("SUPABASE_SERVICE_ROLE_KEY")
  })
})
