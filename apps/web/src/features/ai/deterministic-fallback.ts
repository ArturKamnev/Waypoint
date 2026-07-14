import { AiRouterError } from "@learn2future/ai/server"

/**
 * Router errors in this allow-list mean provider/model/repair attempts were exhausted.
 * Configuration, entitlement, and persistence failures must remain visible instead.
 */
const recoverableCodes = new Set([
  "AI_TIMEOUT",
  "AI_PROVIDER_UNAVAILABLE",
  "AI_PROVIDER_RATE_LIMITED",
  "AI_PROVIDER_RATE_LIMIT",
  "AI_MODEL_CAPABILITY_MISMATCH",
  "AI_PROVIDER_UNSUPPORTED_SCHEMA",
  "AI_PROVIDER_INVALID_RESPONSE",
  "AI_EMPTY_RESPONSE",
  "AI_INVALID_JSON",
  "AI_INVALID_OUTPUT",
  "AI_SCHEMA_VALIDATION_FAILED",
  "AI_DOMAIN_VALIDATION_FAILED",
  "AI_ALL_MODELS_FAILED",
  "AI_ROADMAP_GRAPH_INVALID",
  "AI_OUTPUT_TRUNCATED",
  "AI_PROVIDER_REFUSAL",
  "AI_RESPONSE_TOKEN_LIMIT",
])

export function shouldUseDeterministicFallback(cause: unknown) {
  return cause instanceof AiRouterError && recoverableCodes.has(cause.code)
}

export function fallbackFailureCode(cause: unknown) {
  return cause instanceof AiRouterError ? cause.code : "AI_PROVIDER_UNAVAILABLE"
}
