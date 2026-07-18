import "server-only"
import type { z } from "zod"

import { createAiRouterConfig, parseAiEnvironment } from "./config/environment"
import { createConsoleAiOperationLogger } from "./logging/ai-operation-logger"
import { OpenAiProvider } from "./providers/openai-provider"
import { OpenRouterProvider } from "./providers/openrouter-provider"
import { AiRouter, type AiRouterDependencies } from "./router/ai-router"
import type { AiRouterExecuteInput, AiUsageStore } from "./router/types"

export function createAiRouterFromEnvironment(
  usageStore: AiUsageStore,
  dependencies: Pick<AiRouterDependencies, "now"> = {},
) {
  const environment = parseAiEnvironment(process.env)
  return createAiRouterFromConfig(
    usageStore,
    createAiRouterConfig(environment),
    dependencies,
    environment,
  )
}

/** Builds a router from a validated server-side runtime version. Provider keys remain environment-only. */
export function createAiRouterFromConfig(
  usageStore: AiUsageStore,
  config: ReturnType<typeof createAiRouterConfig>,
  dependencies: Pick<AiRouterDependencies, "now"> = {},
  environment = parseAiEnvironment(process.env),
) {
  const isOpenRouterFreeMode =
    environment.AI_RELIABILITY_MODE === "free_alpha" ||
    environment.AI_PROVIDER_MODE === "openrouter_free" ||
    config.reliabilityMode === "free_alpha"
  const environmentName = process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown"
  const openRouterApiKey = environment.OPENROUTER_API_KEY
  const directOpenAiApiKey = environment.OPENAI_API_KEY
  const openRouterConfigured = Boolean(openRouterApiKey)
  const directOpenAiConfigured = Boolean(directOpenAiApiKey)
  logProviderConnectionState({
    provider: "openrouter",
    secretRef: "OPENROUTER_API_KEY",
    secretConfigured: openRouterConfigured,
    environment: environmentName,
    normalizedErrorCode: openRouterConfigured ? undefined : "AI_PROVIDER_NOT_CONFIGURED",
  })
  logProviderConnectionState({
    provider: "openai_direct",
    secretRef: "OPENAI_API_KEY",
    secretConfigured: directOpenAiConfigured,
    environment: environmentName,
    normalizedErrorCode:
      environment.OPENAI_DIRECT_ENABLED && !directOpenAiConfigured
        ? "AI_PROVIDER_NOT_CONFIGURED"
        : undefined,
  })
  const providers = [
    ...(!isOpenRouterFreeMode && environment.OPENAI_DIRECT_ENABLED && directOpenAiApiKey
      ? [new OpenAiProvider(directOpenAiApiKey)]
      : []),
    ...((isOpenRouterFreeMode || environment.OPENROUTER_ENABLED) && openRouterApiKey
      ? [new OpenRouterProvider(openRouterApiKey)]
      : []),
  ]

  return new AiRouter(config, {
    ...dependencies,
    providers,
    usageStore,
    logger: createConsoleAiOperationLogger(),
  })
}

/** Metadata-only diagnostics: never add credentials, authorization headers, or response bodies here. */
function logProviderConnectionState(input: {
  provider: "openrouter" | "openai_direct"
  secretRef: "OPENROUTER_API_KEY" | "OPENAI_API_KEY"
  secretConfigured: boolean
  environment: string
  normalizedErrorCode: "AI_PROVIDER_NOT_CONFIGURED" | undefined
}) {
  console.info("learn2future.ai.provider_connection", {
    ...input,
    responseStatus: null,
    requestId: "startup",
  })
}

export async function executeStructuredAiTaskWithConfig<TSchema extends z.ZodType>(
  usageStore: AiUsageStore,
  config: ReturnType<typeof createAiRouterConfig>,
  input: AiRouterExecuteInput<TSchema>,
) {
  return createAiRouterFromConfig(usageStore, config).execute({
    ...input,
    languageValidator: input.languageValidator ?? isRussianLearnerContent,
  })
}

/** The sole feature-facing entry point for a validated structured AI task. */
export async function executeStructuredAiTask<TSchema extends z.ZodType>(
  usageStore: AiUsageStore,
  input: AiRouterExecuteInput<TSchema>,
) {
  return createAiRouterFromEnvironment(usageStore).execute({
    ...input,
    languageValidator: input.languageValidator ?? isRussianLearnerContent,
  })
}

/** Rejects materially English learner prose while intentionally ignoring IDs and code. */
export function isRussianLearnerContent(value: unknown): boolean {
  const text = collectLearnerText(value)
  const cyrillic = (text.match(/[А-Яа-яЁё]/g) ?? []).length
  const latin = (text.match(/[A-Za-z]/g) ?? []).length
  return cyrillic >= 24 && cyrillic * 2 >= latin
}

function collectLearnerText(value: unknown, key = ""): string {
  if (typeof value === "string")
    return ["code", "language", "id", "temporaryId"].includes(key) ? "" : value
  if (Array.isArray(value)) return value.map((entry) => collectLearnerText(entry, key)).join(" ")
  if (!value || typeof value !== "object") return ""
  return Object.entries(value)
    .map(([entryKey, entryValue]) => collectLearnerText(entryValue, entryKey))
    .join(" ")
}

export {
  createAiRouterConfig,
  parseAiEnvironment,
  safeParseAiEnvironment,
} from "./config/environment"
export { AiRouter } from "./router/ai-router"
export { AiRouterError, type AiErrorCode } from "./errors/ai-error"
export { OpenAiProvider, OpenAIAdapter } from "./providers/openai-provider"
export { OpenRouterProvider, OpenRouterAdapter } from "./providers/openrouter-provider"
export { AI_MODEL_CAPABILITIES, normalizeAiModelCapabilities, type AiModelCapability } from "./capabilities"
export type { AiProviderAdapter, AiProviderProbeResult } from "./providers/provider"
export {
  createConsoleAiOperationLogger,
  type AiOperationLogger,
} from "./logging/ai-operation-logger"
export { createStrictJsonSchema } from "./structured-output"
export { MockAiProvider, type MockAiProviderHandler } from "./providers/mock-provider"
export {
  AI_TASK_TYPES,
  type AiModelPrice,
  type AiPricingConfig,
  type AiProviderName,
  type AiRequestLog,
  type AiRouterConfig,
  type AiRouterExecuteInput,
  type AiRouterLimits,
  type AiRouterResult,
  type AiRoutingRule,
  type AiRoutingRules,
  type AiTaskInput,
  type AiTaskType,
  type AiUsageStore,
  type AiUsageSummary,
} from "./router/types"
export type { AiRouterDependencies } from "./router/ai-router"
export { calculateEstimatedCostUsd, modelPricingKey } from "./usage/pricing"
