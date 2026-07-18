import "server-only"

import {
  createAiRouterConfig,
  executeStructuredAiTaskWithConfig,
  parseAiEnvironment,
  type AiRouterConfig,
  type AiRouterExecuteInput,
  type AiUsageStore,
} from "@learn2future/ai/server"
import { createServiceSupabaseClient } from "@learn2future/database/server"
import type { z } from "zod"

import { aiRuntimeConfigSchema } from "@/features/admin/schemas"

let cached: { expiresAt: number; config: AiRouterConfig; version: string } | null = null
const RUNTIME_CONFIG_TTL_MS = 30_000

async function getRuntimeAiRouterConfig(): Promise<AiRouterConfig> {
  const fallback = createAiRouterConfig(parseAiEnvironment(process.env))
  if (cached && cached.expiresAt > Date.now()) return cached.config
  try {
    const db = createServiceSupabaseClient()
    const useControlPlaneV2 = parseAiEnvironment(process.env).AI_CONTROL_PLANE_V2
    const result = useControlPlaneV2
      ? await db
          .from("ai_config_versions")
          .select("id, config")
          .eq("status", "published")
          .maybeSingle()
      : await db.from("ai_runtime_config").select("id, config").eq("status", "active").maybeSingle()
    const { data, error } = result
    if (error || !data) return fallback
    const runtime = aiRuntimeConfigSchema.parse(data.config)
    const config: AiRouterConfig = {
      routingRules: runtime.routingRules as AiRouterConfig["routingRules"],
      pricing: fallback.pricing,
      limits: {
        ...fallback.limits,
        enabled: runtime.enabled && fallback.limits.enabled,
        maxUserRequestsPerDay: Math.min(
          runtime.dailyUserLimit,
          fallback.limits.maxUserRequestsPerDay,
        ),
        maxOutputTokens: Math.min(runtime.maxOutputTokens, fallback.limits.maxOutputTokens),
        maxGlobalDailyBudgetUsd: Math.min(
          runtime.globalDailyBudgetUsd,
          fallback.limits.maxGlobalDailyBudgetUsd,
        ),
        taskTimeoutMs: Object.fromEntries(
          Object.entries(runtime.taskTimeoutMs).map(([task, timeout]) => [
            task,
            Math.min(timeout, fallback.limits.timeoutMs),
          ]),
        ) as AiRouterConfig["limits"]["taskTimeoutMs"],
      },
      reliabilityMode: runtime.mode,
    }
    cached = { config, version: data.id, expiresAt: Date.now() + RUNTIME_CONFIG_TTL_MS }
    return config
  } catch {
    return fallback
  }
}

export async function executeConfiguredStructuredAiTask<TSchema extends z.ZodType>(
  usageStore: AiUsageStore,
  input: AiRouterExecuteInput<TSchema>,
) {
  return executeStructuredAiTaskWithConfig(usageStore, await getRuntimeAiRouterConfig(), input)
}

export function invalidateAiRuntimeConfigCache() {
  cached = null
}
