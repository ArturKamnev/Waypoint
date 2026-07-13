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
  content: string
  usage?: AiProviderUsage
}

export interface AiProvider {
  readonly name: AiProviderName
  complete(request: AiProviderRequest): Promise<AiProviderResponse>
}
