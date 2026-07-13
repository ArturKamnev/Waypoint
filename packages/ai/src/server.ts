import "server-only"

import { createAiRouterConfig, parseAiEnvironment } from "./config/environment"
import { OpenAiProvider } from "./providers/openai-provider"
import { OpenRouterProvider } from "./providers/openrouter-provider"
import { AiRouter, type AiRouterDependencies } from "./router/ai-router"
import type { AiUsageStore } from "./router/types"

export function createAiRouterFromEnvironment(
  usageStore: AiUsageStore,
  dependencies: Pick<AiRouterDependencies, "now"> = {},
) {
  const environment = parseAiEnvironment(process.env)
  const providers = [
    ...(environment.OPENAI_API_KEY ? [new OpenAiProvider(environment.OPENAI_API_KEY)] : []),
    ...(environment.OPENROUTER_ENABLED && environment.OPENROUTER_API_KEY
      ? [new OpenRouterProvider(environment.OPENROUTER_API_KEY)]
      : []),
  ]

  return new AiRouter(createAiRouterConfig(environment), { ...dependencies, providers, usageStore })
}

export {
  createAiRouterConfig,
  parseAiEnvironment,
  safeParseAiEnvironment,
} from "./config/environment"
export { AiRouter } from "./router/ai-router"
export { AiRouterError, type AiErrorCode } from "./errors/ai-error"
export { OpenAiProvider } from "./providers/openai-provider"
export { OpenRouterProvider } from "./providers/openrouter-provider"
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
