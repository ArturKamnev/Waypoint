import type { AiProviderName, AiTaskInput } from "../router/types"

export interface AiProviderRequest {
  model: string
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

export interface AiProvider {
  readonly name: AiProviderName
  complete(request: AiProviderRequest): Promise<AiProviderResponse>
  /** Returns false only when a configured model cannot meet this structured request. */
  isStructuredOutputModelAvailable?(model: string, signal: AbortSignal): Promise<boolean>
  /** Runtime catalogue check. Implementations must fail closed for unknown structured models. */
  getModelCapabilities?(model: string, signal: AbortSignal): Promise<AiModelCapabilities | null>
}
