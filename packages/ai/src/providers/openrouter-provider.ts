import type { AiProvider, AiProviderRequest, AiProviderResponse } from "./provider"
import { requestChatCompletion, type FetchImplementation } from "./http-provider"

export class OpenRouterProvider implements AiProvider {
  readonly name = "openrouter"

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
    // The free router is capability-filtered by `provider.require_parameters` in the request.
    if (model === "openrouter/free") return true

    try {
      const response = await this.fetchImplementation(
        `https://openrouter.ai/api/v1/models/${model.split("/").map(encodeURIComponent).join("/")}`,
        { signal },
      )
      if (!response.ok) return false
      const body = (await response.json()) as {
        data?: {
          id?: unknown
          pricing?: { prompt?: unknown; completion?: unknown }
          expiration_date?: unknown
          supported_parameters?: unknown
        }
      }
      const details = body.data
      if (!details || details.id !== model) return false
      if (details.pricing?.prompt !== "0" || details.pricing?.completion !== "0") return false
      if (typeof details.expiration_date === "string" && Date.parse(details.expiration_date) <= Date.now()) return false
      return Array.isArray(details.supported_parameters) && details.supported_parameters.some(
        (parameter) => parameter === "structured_outputs" || parameter === "response_format",
      )
    } catch {
      return false
    }
  }
}
