import type {
  AiModelCapabilities,
  AiProvider,
  AiProviderAdapter,
  AiProviderProbeResult,
  AiProviderRequest,
  AiProviderResponse,
  AiProviderUsage,
} from "./provider"
import { requestChatCompletion, type FetchImplementation } from "./http-provider"

export class OpenRouterProvider implements AiProvider, AiProviderAdapter {
  readonly name = "openrouter"
  private static catalogueCache: {
    expiresAt: number
    entries: Map<string, AiModelCapabilities>
  } | null = null
  private static lastSuccessfulCatalogue: Map<string, AiModelCapabilities> | null = null

  constructor(
    private readonly apiKey: string,
    private readonly fetchImplementation: FetchImplementation = fetch,
  ) {}

  static invalidateModelCatalogue() {
    OpenRouterProvider.catalogueCache = null
    OpenRouterProvider.lastSuccessfulCatalogue = null
  }

  complete(request: AiProviderRequest): Promise<AiProviderResponse> {
    return request.input.structuredOutput
      ? this.generateStructured(request)
      : this.generateText(request)
  }

  generateText(request: AiProviderRequest): Promise<AiProviderResponse> {
    return requestChatCompletion(
      "https://openrouter.ai/api/v1/chat/completions",
      this.apiKey,
      request,
      this.fetchImplementation,
    )
  }

  generateStructured(request: AiProviderRequest): Promise<AiProviderResponse> {
    return requestChatCompletion(
      "https://openrouter.ai/api/v1/chat/completions",
      this.apiKey,
      request,
      this.fetchImplementation,
    )
  }

  async listModels(signal: AbortSignal): Promise<readonly AiModelCapabilities[]> {
    return [...(await this.getCatalogue(signal)).values()]
  }

  async probeModel(
    modelId: string,
    requiredCapabilities: readonly string[],
    signal: AbortSignal,
  ): Promise<AiProviderProbeResult> {
    const capabilities = await this.getModelCapabilities(modelId, signal)
    const supported = new Set([
      "text",
      ...(capabilities?.structuredOutputs && capabilities.jsonSchema ? ["structured_output"] : []),
    ])
    return {
      modelId,
      healthy:
        Boolean(capabilities) &&
        requiredCapabilities.every((capability) => supported.has(capability)),
      capabilities: [...supported],
    }
  }

  async healthCheck(signal: AbortSignal): Promise<boolean> {
    return (await this.listModels(signal)).length > 0
  }

  normalizeError(error: unknown): Error {
    return error instanceof Error ? error : new Error("AI provider returned an unknown error")
  }

  estimateCost(usage: AiProviderUsage, model: string): number | null {
    const cached = OpenRouterProvider.catalogueCache?.entries.get(model)
    if (!cached) return null
    return usage.inputTokens * cached.promptPrice + usage.outputTokens * cached.completionPrice
  }

  getRequestMetadata(response: AiProviderResponse) {
    return { actualModel: response.actualModel, finishReason: response.finishReason }
  }

  async isStructuredOutputModelAvailable(model: string, signal: AbortSignal): Promise<boolean> {
    const capabilities = await this.getModelCapabilities(model, signal)
    return Boolean(capabilities?.structuredOutputs && capabilities.jsonSchema)
  }

  async getModelCapabilities(
    model: string,
    signal: AbortSignal,
  ): Promise<AiModelCapabilities | null> {
    const catalogue = await this.getCatalogue(signal)
    return catalogue.get(model) ?? null
  }

  private async getCatalogue(signal: AbortSignal): Promise<Map<string, AiModelCapabilities>> {
    const cached = OpenRouterProvider.catalogueCache
    if (cached && cached.expiresAt > Date.now()) return cached.entries
    try {
      const response = await this.fetchImplementation("https://openrouter.ai/api/v1/models", {
        signal,
      })
      if (!response.ok) return OpenRouterProvider.lastSuccessfulCatalogue ?? new Map()
      const body = (await response.json()) as {
        data?: Array<{
          id?: unknown
          pricing?: { prompt?: unknown; completion?: unknown }
          expiration_date?: unknown
          supported_parameters?: unknown
          context_length?: unknown
          top_provider?: { max_completion_tokens?: unknown }
        }>
      }
      if (!Array.isArray(body.data)) return OpenRouterProvider.lastSuccessfulCatalogue ?? new Map()
      const checkedAt = new Date()
      const entries = new Map<string, AiModelCapabilities>()
      for (const details of body.data) {
        if (typeof details.id !== "string") continue
        const promptPrice = numberValue(details.pricing?.prompt)
        const completionPrice = numberValue(details.pricing?.completion)
        if (promptPrice === null || completionPrice === null) continue
        const supportedParameters = Array.isArray(details.supported_parameters)
          ? details.supported_parameters.filter(
              (parameter): parameter is string => typeof parameter === "string",
            )
          : []
        const expirationDate =
          typeof details.expiration_date === "string" ? details.expiration_date : undefined
        if (expirationDate && Date.parse(expirationDate) <= checkedAt.getTime()) continue
        const contextLength = numberValue(details.context_length) ?? undefined
        const maxCompletionTokens =
          numberValue(details.top_provider?.max_completion_tokens) ?? contextLength
        entries.set(details.id, {
          id: details.id,
          promptPrice,
          completionPrice,
          supportedParameters,
          ...(contextLength === undefined ? {} : { contextLength }),
          ...(expirationDate === undefined ? {} : { expirationDate }),
          checkedAt,
          structuredOutputs: supportedParameters.includes("structured_outputs"),
          jsonSchema: supportedParameters.includes("response_format"),
          requireParameters: true,
          ...(maxCompletionTokens === undefined ? {} : { maxOutputTokens: maxCompletionTokens }),
        })
      }
      OpenRouterProvider.lastSuccessfulCatalogue = entries
      OpenRouterProvider.catalogueCache = { entries, expiresAt: Date.now() + 15 * 60_000 }
      return entries
    } catch {
      return OpenRouterProvider.lastSuccessfulCatalogue ?? new Map()
    }
  }
}

export { OpenRouterProvider as OpenRouterAdapter }

function numberValue(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value)))
    return Number(value)
  return null
}
