export const AI_ERROR_CODES = [
  "AI_DISABLED",
  "AI_DUPLICATE_REQUEST_ID",
  "AI_USER_DAILY_REQUEST_LIMIT",
  "AI_GLOBAL_DAILY_BUDGET_EXCEEDED",
  "AI_RESPONSE_TOKEN_LIMIT",
  "AI_OUTPUT_TRUNCATED",
  "AI_PROVIDER_REFUSAL",
  "AI_TIMEOUT",
  "AI_PROVIDER_NOT_CONFIGURED",
  "AI_PROVIDER_UNAUTHORIZED",
  "AI_PROVIDER_AUTHENTICATION",
  "AI_PROVIDER_PAYMENT_REQUIRED",
  "AI_PROVIDER_REQUEST_INVALID",
  "AI_PROVIDER_UNAVAILABLE",
  "AI_PROVIDER_RATE_LIMITED",
  "AI_PROVIDER_UNSUPPORTED_SCHEMA",
  "AI_MODEL_CAPABILITY_MISMATCH",
  "AI_PROVIDER_RATE_LIMIT",
  "AI_PROVIDER_ERROR",
  "AI_PROVIDER_INVALID_RESPONSE",
  "AI_EMPTY_RESPONSE",
  "AI_INVALID_JSON",
  "AI_INVALID_OUTPUT",
  "AI_INVALID_ROADMAP_STRUCTURE",
  "AI_INVALID_ROADMAP_GRAPH",
  "AI_SCHEMA_VALIDATION_FAILED",
  "AI_DOMAIN_VALIDATION_FAILED",
  "AI_ALL_MODELS_FAILED",
  "AI_FALLBACK_CREATION_FAILED",
  "AI_ROADMAP_GRAPH_INVALID",
  "AI_PERSISTENCE_FAILED",
  "AI_USAGE_LOG_FAILED",
] as const

export type AiErrorCode = (typeof AI_ERROR_CODES)[number]

const publicMessages: Record<AiErrorCode, string> = {
  AI_DISABLED: "AI is temporarily unavailable.",
  AI_DUPLICATE_REQUEST_ID: "This AI request was already processed.",
  AI_USER_DAILY_REQUEST_LIMIT: "Your daily AI request limit has been reached.",
  AI_GLOBAL_DAILY_BUDGET_EXCEEDED: "AI is temporarily unavailable.",
  AI_RESPONSE_TOKEN_LIMIT: "The AI response exceeded the allowed size.",
  AI_OUTPUT_TRUNCATED: "The AI response was truncated.",
  AI_PROVIDER_REFUSAL: "AI could not provide a response.",
  AI_TIMEOUT: "The AI request timed out.",
  AI_PROVIDER_NOT_CONFIGURED: "AI is temporarily unavailable.",
  AI_PROVIDER_UNAUTHORIZED: "AI is temporarily unavailable.",
  AI_PROVIDER_AUTHENTICATION: "AI is temporarily unavailable.",
  AI_PROVIDER_PAYMENT_REQUIRED: "AI is temporarily unavailable.",
  AI_PROVIDER_REQUEST_INVALID: "AI is temporarily unavailable.",
  AI_PROVIDER_UNAVAILABLE: "AI is temporarily unavailable.",
  AI_PROVIDER_RATE_LIMITED: "AI is temporarily busy. Please try again later.",
  AI_PROVIDER_UNSUPPORTED_SCHEMA: "AI is temporarily unavailable.",
  AI_PROVIDER_RATE_LIMIT: "AI is temporarily busy. Please try again later.",
  AI_PROVIDER_ERROR: "AI is temporarily unavailable.",
  AI_PROVIDER_INVALID_RESPONSE: "AI returned an invalid response.",
  AI_EMPTY_RESPONSE: "AI returned an empty response.",
  AI_INVALID_JSON: "AI returned an invalid response.",
  AI_INVALID_OUTPUT: "AI returned an invalid response.",
  AI_INVALID_ROADMAP_STRUCTURE: "AI returned an invalid roadmap structure.",
  AI_INVALID_ROADMAP_GRAPH: "AI returned an invalid roadmap graph.",
  AI_SCHEMA_VALIDATION_FAILED: "AI returned an invalid response.",
  AI_DOMAIN_VALIDATION_FAILED: "AI returned an invalid response.",
  AI_MODEL_CAPABILITY_MISMATCH: "AI is temporarily unavailable.",
  AI_ALL_MODELS_FAILED: "AI is temporarily unavailable.",
  AI_FALLBACK_CREATION_FAILED: "AI is temporarily unavailable.",
  AI_ROADMAP_GRAPH_INVALID: "AI returned an invalid roadmap graph.",
  AI_PERSISTENCE_FAILED: "AI could not save the result.",
  AI_USAGE_LOG_FAILED: "AI is temporarily unavailable.",
}

export class AiRouterError extends Error {
  readonly code: AiErrorCode
  readonly retryable: boolean

  readonly providerStatus?: number
  readonly actualModel?: string
  readonly finishReason?: string | null
  readonly contentType?: "string" | "array" | "null" | "object"
  readonly contentLength?: number
  readonly openRouterErrorCode?: string | undefined
  readonly openRouterErrorMessage?: string | undefined

  constructor(code: AiErrorCode, options: {
    retryable?: boolean
    providerStatus?: number
    actualModel?: string
    finishReason?: string | null
    contentType?: "string" | "array" | "null" | "object"
    contentLength?: number
    openRouterErrorCode?: string | undefined
    openRouterErrorMessage?: string | undefined
  } = {}) {
    super(publicMessages[code])
    this.name = "AiRouterError"
    this.code = code
    this.retryable = options.retryable ?? false
    if (options.providerStatus !== undefined) this.providerStatus = options.providerStatus
    if (options.actualModel !== undefined) this.actualModel = options.actualModel
    if (options.finishReason !== undefined) this.finishReason = options.finishReason
    if (options.contentType !== undefined) this.contentType = options.contentType
    if (options.contentLength !== undefined) this.contentLength = options.contentLength
    if (options.openRouterErrorCode !== undefined) this.openRouterErrorCode = options.openRouterErrorCode
    if (options.openRouterErrorMessage !== undefined)
      this.openRouterErrorMessage = options.openRouterErrorMessage
  }
}

export function normalizeAiError(error: unknown): AiRouterError {
  if (error instanceof AiRouterError) return error
  if (error instanceof DOMException && error.name === "AbortError") {
    return new AiRouterError("AI_TIMEOUT", { retryable: true })
  }

  return new AiRouterError("AI_PROVIDER_ERROR", { retryable: true })
}
