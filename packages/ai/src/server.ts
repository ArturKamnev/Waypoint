import "server-only"

import {
  createAiRouterConfig,
  parseAiEnvironment,
} from "./config/environment"
import { createConsoleAiOperationLogger } from "./logging/ai-operation-logger"
import { OpenAiProvider } from "./providers/openai-provider"
import { OpenRouterProvider } from "./providers/openrouter-provider"
import { AiRouter, type AiRouterDependencies } from "./router/ai-router"
import type { AiUsageStore } from "./router/types"

export function createAiRouterFromEnvironment(
  usageStore: AiUsageStore,
  dependencies: Pick<AiRouterDependencies, "now"> = {},
) {
  const environment = parseAiEnvironment(process.env)
  const isOpenRouterFreeMode = environment.AI_PROVIDER_MODE === "openrouter_free"
  const providers = [
    ...(!isOpenRouterFreeMode && environment.OPENAI_API_KEY
      ? [new OpenAiProvider(environment.OPENAI_API_KEY)]
      : []),
    ...((isOpenRouterFreeMode || environment.OPENROUTER_ENABLED) && environment.OPENROUTER_API_KEY
      ? [new OpenRouterProvider(environment.OPENROUTER_API_KEY)]
      : []),
  ]

  return new AiRouter(createAiRouterConfig(environment), {
    ...dependencies,
    providers,
    usageStore,
    logger: createConsoleAiOperationLogger(),
  })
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
export { createConsoleAiOperationLogger, type AiOperationLogger } from "./logging/ai-operation-logger"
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
