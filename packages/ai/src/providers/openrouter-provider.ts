import type {
  AiModelCapabilities,
  AiProvider,
  AiProviderRequest,
  AiProviderResponse,
} from "./provider"
import { requestChatCompletion, type FetchImplementation } from "./http-provider"

export class OpenRouterProvider implements AiProvider {
  readonly name = "openrouter"
  private readonly capabilityCache = new Map<string, { expiresAt: number; value: AiModelCapabilities | null }>()

  constructor(
    private readonly apiKey: string,
    private readonly fetchImplementation: FetchImplementation = fetch,
  ) {}

  complete(request: AiProviderRequest): Promise<AiProviderResponse> {
    return requestChatCompletion(
      "https://openrouter.ai/api/v1/chat/completions",
      this.apiKey,
      request,
      this.fetchImplementation,
    )
  }

  async isStructuredOutputModelAvailable(model: string, signal: AbortSignal): Promise<boolean> {
    const capabilities = await this.getModelCapabilities(model, signal)
    return Boolean(capabilities?.structuredOutputs && capabilities.jsonSchema)
  }

  async getModelCapabilities(model: string, signal: AbortSignal): Promise<AiModelCapabilities | null> {
    const cached = this.capabilityCache.get(model)
    if (cached && cached.expiresAt > Date.now()) return cached.value
    try {
      const response = await this.fetchImplementation(
        `https://openrouter.ai/api/v1/model/${model.split("/").map(encodeURIComponent).join("/")}`,
        { signal },
      )
      if (!response.ok) return this.cache(model, null)
      const body = (await response.json()) as {
        data?: {
          id?: unknown
          pricing?: { prompt?: unknown; completion?: unknown }
          expiration_date?: unknown
          supported_parameters?: unknown
          context_length?: unknown
        }
      }
      const details = body.data
      if (!details || details.id !== model) return this.cache(model, null)
      if (typeof details.expiration_date === "string" && Date.parse(details.expiration_date) <= Date.now()) return this.cache(model, null)
      const supported = Array.isArray(details.supported_parameters) ? details.supported_parameters : []
      const supportsSchema = supported.some(
        (parameter) => parameter === "structured_outputs" || parameter === "response_format",
      )
      return this.cache(model, {
        structuredOutputs: supportsSchema,
        jsonSchema: supportsSchema,
        requireParameters: true,
        ...(typeof details.context_length === "number" ? { maxOutputTokens: details.context_length } : {}),
      })
    } catch {
      return this.cache(model, null)
    }
  }

  private cache(model: string, value: AiModelCapabilities | null) {
    this.capabilityCache.set(model, { value, expiresAt: Date.now() + 5 * 60_000 })
    return value
  }
}
