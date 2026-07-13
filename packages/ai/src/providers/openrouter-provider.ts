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
}
