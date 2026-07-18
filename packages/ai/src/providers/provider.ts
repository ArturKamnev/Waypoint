import type { AiProviderName, AiTaskInput } from "../router/types"

export interface AiProviderRequest {
  model: string
  /** OpenRouter resolves these candidates server-side within the same HTTP request. */
  models?: readonly string[]
  input: AiTaskInput
  maxOutputTokens: number
  signal: AbortSignal
}

export interface AiProviderUsage {
  inputTokens: number
  outputTokens: number
}

export interface AiProviderResponse {
  content?: string
  structuredOutput?: unknown
  usage?: AiProviderUsage
  actualModel?: string | undefined
  finishReason?: string | null | undefined
  httpStatus?: number | undefined
  contentType?: "string" | "array" | "null" | "object" | undefined
  contentLength?: number | undefined
  /** Safe echo of the final request contract, excluding prompts and credentials. */
  responseFormatUsed?: "json_object" | "json_schema" | undefined
  strictMode?: boolean | undefined
  requireParameters?: boolean | undefined
}

export interface AiModelCapabilities {
  /** Exact provider catalogue ID; aliases and base paid IDs are never inferred. */
  id: string
  promptPrice: number
  completionPrice: number
  supportedParameters: readonly string[]
  contextLength?: number
  expirationDate?: string
  checkedAt: Date
  structuredOutputs: boolean
  jsonSchema: boolean
  requireParameters: boolean
  maxOutputTokens?: number
}

export interface AiProviderProbeResult {
  modelId: string
  healthy: boolean
  capabilities: readonly string[]
  actualModel?: string
  errorCode?: string
}

/**
 * Provider-neutral Control Plane contract. Credentials stay in server
 * environment variables; model and policy data never carry a secret.
 */
export interface AiProviderAdapter {
  readonly name: AiProviderName
  listModels(signal: AbortSignal): Promise<readonly AiModelCapabilities[]>
  probeModel(
    modelId: string,
    requiredCapabilities: readonly string[],
    signal: AbortSignal,
  ): Promise<AiProviderProbeResult>
  generateText(request: AiProviderRequest): Promise<AiProviderResponse>
  generateStructured(request: AiProviderRequest): Promise<AiProviderResponse>
  healthCheck(signal: AbortSignal): Promise<boolean>
  normalizeError(error: unknown): Error
  estimateCost(usage: AiProviderUsage, model: string): number | null
  getRequestMetadata(
    response: AiProviderResponse,
  ): Pick<AiProviderResponse, "actualModel" | "finishReason">
}

export interface AiProvider {
  readonly name: AiProviderName
  complete(request: AiProviderRequest): Promise<AiProviderResponse>
  /** Returns false only when a configured model cannot meet this structured request. */
  isStructuredOutputModelAvailable?(model: string, signal: AbortSignal): Promise<boolean>
  /** Runtime catalogue check. Implementations must fail closed for unknown structured models. */
  getModelCapabilities?(model: string, signal: AbortSignal): Promise<AiModelCapabilities | null>
}
