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
}

export interface AiProvider {
  readonly name: AiProviderName
  complete(request: AiProviderRequest): Promise<AiProviderResponse>
  /** Returns false only when a configured model cannot meet this structured request. */
  isStructuredOutputModelAvailable?(model: string, signal: AbortSignal): Promise<boolean>
}
