import { createAiRouterConfig, parseAiEnvironment } from "@learn2future/ai/server"
import { createServiceSupabaseClient } from "@learn2future/database/server"

import { AiControlCenter } from "@/features/admin/components/ai-control-center"
import { AdminPage } from "@/features/admin/components/page"
import { aiRuntimeConfigSchema, type AiRuntimeConfigInput } from "@/features/admin/schemas"
import { requireAdmin } from "@/features/admin/server"

function environmentRuntimeConfig(): AiRuntimeConfigInput {
  const router = createAiRouterConfig(parseAiEnvironment(process.env))
  const taskSettings = Object.fromEntries(
    Object.entries(router.routingRules).map(([task]) => [
      task,
      {
        enabled: true,
        timeoutMs:
          router.limits.taskTimeoutMs[task as keyof typeof router.limits.taskTimeoutMs] ??
          router.limits.timeoutMs,
        maxOutputTokens: router.limits.maxOutputTokens,
        maxAttempts: 3,
        repairEnabled: true,
        deterministicFallbackEnabled: true,
        strictJsonSchema: task !== "hint_generation",
      },
    ]),
  )
  return aiRuntimeConfigSchema.parse({
    enabled: router.limits.enabled,
    mode: router.reliabilityMode,
    defaultProvider: router.routingRules.goal_validation.primary.provider,
    routingRules: router.routingRules,
    textModelPool: [],
    structuredModelPool: [],
    maxAttempts: 3,
    repairEnabled: true,
    deterministicFallbackEnabled: true,
    taskTimeoutMs: router.limits.taskTimeoutMs,
    maxOutputTokens: router.limits.maxOutputTokens,
    dailyUserLimit: router.limits.maxUserRequestsPerDay,
    globalDailyBudgetUsd: router.limits.maxGlobalDailyBudgetUsd,
    circuitBreaker: { failureThreshold: 3, cooldownSeconds: 900 },
    confidenceThreshold: 0.7,
    secondaryReviewThreshold: 0.5,
    russianResponseRequired: true,
    capabilityRegistryCacheSeconds: 900,
    taskSettings,
    roleLimits: {
      user: router.limits.maxUserRequestsPerDay,
      alpha: router.limits.maxUserRequestsPerDay * 2,
      admin: router.limits.maxUserRequestsPerDay * 5,
      adminTest: 10,
    },
    budgets: {
      dailyUsd: router.limits.maxGlobalDailyBudgetUsd,
      monthlyUsd: router.limits.maxGlobalDailyBudgetUsd * 30,
      warningPercent: 80,
      hardStop: true,
      freeOnlyAfterWarning: false,
      deterministicFallbackAfterStop: true,
      maxRequestUsd: router.limits.maxEstimatedRequestCostUsd,
      maxUserDailyUsd: router.limits.maxEstimatedRequestCostUsd * 8,
      maxProjectDailyUsd: router.limits.maxEstimatedRequestCostUsd * 20,
    },
    reliability: {
      circuitBreakerEnabled: router.limits.circuitBreakerEnabled ?? true,
      windowSeconds: 600,
      autoRecover: true,
      responseHealingEnabled: true,
    },
    evaluation: {
      defaultPassingScore: 70,
      requiredCriteriaMandatory: true,
      maxReviewAttempts: 1,
      objectiveToolsEnabled: true,
    },
  })
}

export default async function AdminAiPage() {
  const actor = await requireAdmin("/admin/ai")
  const db = createServiceSupabaseClient()
  const { data, error } = await db
    .from("ai_runtime_config")
    .select("id, version, status, config, change_reason, created_at, activated_at")
    .order("version", { ascending: false })
    .limit(30)
  if (error) throw error
  const active = data?.find((version) => version.status === "active") ?? null
  const draft = data?.find((version) => version.status === "draft") ?? null
  const sourceConfig = draft?.config ?? active?.config
  const initialConfig = sourceConfig
    ? aiRuntimeConfigSchema.parse(sourceConfig)
    : environmentRuntimeConfig()
  const versions = (data ?? []).map((version) => ({
    id: version.id,
    version: version.version,
    status: version.status,
    changeReason: version.change_reason,
    createdAt: version.created_at,
    activatedAt: version.activated_at,
  }))
  return (
    <AdminPage
      title="Настройки наставника"
      description="Версионируемая конфигурация. Активная версия неизменяема; ограничения окружения остаются верхней границей безопасности."
    >
      <AiControlCenter
        canEdit={actor.role === "superadmin"}
        initialConfig={initialConfig}
        versions={versions}
        activeId={active?.id ?? null}
      />
    </AdminPage>
  )
}
