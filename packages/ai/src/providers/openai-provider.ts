import type { AiModelCapabilities, AiProvider, AiProviderRequest, AiProviderResponse } from "./provider"
import { requestChatCompletion, type FetchImplementation } from "./http-provider"

export class OpenAiProvider implements AiProvider {
  readonly name = "openai"

  constructor(
    private readonly apiKey: string,
    private readonly fetchImplementation: FetchImplementation = fetch,
  ) {}

  complete(request: AiProviderRequest): Promise<AiProviderResponse> {
    return requestChatCompletion(
      "https://api.openai.com/v1/chat/completions",
      this.apiKey,
      request,
      this.fetchImplementation,
    )
  }

  getModelCapabilities(model: string): Promise<AiModelCapabilities> {
    // Stable-mode models are configured server-side and must be OpenAI structured-output models.
    return Promise.resolve({
      id: model,
      promptPrice: 0,
      completionPrice: 0,
      supportedParameters: ["response_format", "structured_outputs"],
      checkedAt: new Date(),
      structuredOutputs: true,
      jsonSchema: true,
      requireParameters: true,
    })
  }
}
