import "server-only"

import {
  createAiRouterConfig,
  executeStructuredAiTaskWithConfig,
  OpenRouterProvider,
  parseAiEnvironment,
  type AiRouterConfig,
  type AiRouterExecuteInput,
  type AiUsageStore,
} from "@learn2future/ai/server"
import { createServiceSupabaseClient } from "@learn2future/database/server"
import type { z } from "zod"

import { aiRuntimeConfigSchema } from "@/features/admin/schemas"
import { hasLearnerContentInLocale, withLocaleInstruction } from "./locale"
import type { Locale } from "@/features/presentation/locale"

let cached: {
  expiresAt: number
  config: AiRouterConfig
  version: string
  invalidatedAt: string | null
} | null = null
const RUNTIME_CONFIG_TTL_MS = 30_000

async function getRuntimeAiRouterConfig(): Promise<AiRouterConfig> {
  const environment = parseAiEnvironment(process.env)
  const fallback = createAiRouterConfig(environment)
  const configVersionOverride =
    process.env.VERCEL_ENV === "production"
      ? undefined
      : process.env.AI_CONFIG_VERSION_OVERRIDE?.trim() || undefined
  const useControlPlaneV2 = environment.AI_CONTROL_PLANE_V2 || configVersionOverride !== undefined
  // A published V2 version is an operational boundary. Read it on every new
  // request so publishing is effective immediately across serverless instances.
  if (cached && !useControlPlaneV2 && cached.expiresAt > Date.now()) {
    console.info("learn2future.ai.runtime_config", {
      configVersion: cached.version,
      cacheHit: true,
      cacheInvalidatedAt: cached.invalidatedAt,
    })
    return cached.config
  }
  try {
    const db = createServiceSupabaseClient()
    const result = useControlPlaneV2
      ? configVersionOverride
        ? await db
            .from("ai_config_versions")
            .select("id, version, config")
            .eq("id", configVersionOverride)
            .eq("status", "draft")
            .maybeSingle()
        : await db
            .from("ai_config_versions")
            .select("id, version, config")
            .eq("status", "published")
            .maybeSingle()
      : await db.from("ai_runtime_config").select("id, config").eq("status", "active").maybeSingle()
    const { data, error } = result
    if (error || !data) return fallback
    const runtime = aiRuntimeConfigSchema.parse(data.config)
    const registry = new Map(runtime.modelRegistry.map((model) => [model.model, model]))
    const hydrateCandidate = (candidate: { provider: string; model: string }) => {
      const registered = registry.get(candidate.model)
      return {
        ...candidate,
        ...(registered
          ? {
              modelDatabaseId: registered.databaseId,
              registeredCapabilities: registered.capabilities,
              supportsStructuredOutput: registered.supportsStructuredOutput,
              healthStatus: registered.healthStatus,
              usageScope: registered.usageScope,
            }
          : {}),
      }
    }
    const routingRules = Object.fromEntries(
      Object.entries(runtime.routingRules).map(([task, rule]) => [
        task,
        {
          primary: hydrateCandidate(rule.primary),
          ...(rule.fallback ? { fallback: hydrateCandidate(rule.fallback) } : {}),
          ...(rule.fallbacks ? { fallbacks: rule.fallbacks.map(hydrateCandidate) } : {}),
        },
      ]),
    ) as unknown as AiRouterConfig["routingRules"]
    const structuredModelPool = runtime.structuredModelPool.map(hydrateCandidate)
    const config: AiRouterConfig = {
      routingRules,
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
      configVersion: String("version" in data ? data.version : data.id),
      structuredModelPool,
      responseHealingEnabled: runtime.reliability.responseHealingEnabled && !environment.AI_BUILD_WEEK_MODE,
      taskOutputLimits: Object.fromEntries(
        Object.entries(runtime.taskSettings).map(([taskType, settings]) => [
          taskType,
          settings.maxOutputTokens,
        ]),
      ),
    }
    const previousVersion = cached?.version
    const invalidatedAt = runtime.cacheInvalidatedAt ?? null
    if (previousVersion && previousVersion !== data.id)
      OpenRouterProvider.invalidateModelCatalogue()
    cached = {
      config,
      version: data.id,
      invalidatedAt,
      expiresAt: Date.now() + RUNTIME_CONFIG_TTL_MS,
    }
    console.info("learn2future.ai.runtime_config", {
      configVersion: config.configVersion,
      configSource: configVersionOverride
        ? "preview_override"
        : useControlPlaneV2
          ? "published_v2"
          : "legacy_v1",
      cacheHit: false,
      cacheInvalidatedAt: invalidatedAt,
    })
    return config
  } catch {
    return fallback
  }
}

export async function executeConfiguredStructuredAiTask<TSchema extends z.ZodType>(
  usageStore: AiUsageStore,
  input: AiRouterExecuteInput<TSchema>,
  locale: Locale = "ru",
) {
  console.info("learn2future.ai.locale", {
    taskType: input.taskType,
    requestId: input.requestId,
    locale,
  })
  return executeStructuredAiTaskWithConfig(usageStore, await getRuntimeAiRouterConfig(), {
    ...input,
    input: withLocaleInstruction(input.input, locale),
    languageValidator: (data) => hasLearnerContentInLocale(data, locale),
  })
}

export function invalidateAiRuntimeConfigCache() {
  cached = null
}
