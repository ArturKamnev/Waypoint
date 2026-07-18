import { AiRouterError } from "../errors/ai-error"
import type {
  AiModelCapabilities,
  AiProvider,
  AiProviderAdapter,
  AiProviderProbeResult,
  AiProviderRequest,
  AiProviderResponse,
  AiProviderUsage,
} from "./provider"
import type { FetchImplementation } from "./http-provider"

/** Direct official OpenAI Responses API adapter. */
export class OpenAiProvider implements AiProvider, AiProviderAdapter {
  readonly name = "openai"
  /** Capability is earned by a live probe; model names alone never opt in to structured routes. */
  private static readonly structuredProbeCache = new Map<string, AiModelCapabilities>()

  constructor(
    private readonly apiKey: string,
    private readonly fetchImplementation: FetchImplementation = fetch,
  ) {}

  complete(request: AiProviderRequest): Promise<AiProviderResponse> {
    return request.input.structuredOutput
      ? this.generateStructured(request)
      : this.generateText(request)
  }

  generateText(request: AiProviderRequest): Promise<AiProviderResponse> {
    return this.requestResponsesApi(request)
  }

  generateStructured(request: AiProviderRequest): Promise<AiProviderResponse> {
    return this.requestResponsesApi(request)
  }

  async listModels(signal: AbortSignal): Promise<readonly AiModelCapabilities[]> {
    const response = await this.fetchImplementation("https://api.openai.com/v1/models", {
      headers: { Authorization: `Bearer ${this.apiKey}` },
      signal,
    })
    if (!response.ok) return []
    const parsed = (await response.json()) as { data?: Array<{ id?: unknown }> }
    return (parsed.data ?? []).flatMap((entry) =>
      typeof entry.id === "string" ? [this.capabilities(entry.id, false)] : [],
    )
  }

  async probeModel(
    modelId: string,
    requiredCapabilities: readonly string[],
    signal: AbortSignal,
  ): Promise<AiProviderProbeResult> {
    if (
      !requiredCapabilities.every((capability) =>
        ["text", "structured_output"].includes(capability),
      )
    )
      return {
        modelId,
        healthy: false,
        capabilities: ["text"],
        errorCode: "AI_MODEL_CAPABILITY_MISMATCH",
      }
    try {
      const response = await this.generateStructured({
        model: modelId,
        maxOutputTokens: 32,
        signal,
        input: {
          messages: [{ role: "user", content: 'Верни JSON: {\\"ok\\": true}.' }],
          structuredOutput: {
            name: "capability_probe",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["ok"],
              properties: { ok: { type: "boolean" } },
            },
          },
        },
      })
      const value: unknown = response.structuredOutput ?? JSON.parse(response.content ?? "")
      const healthy = Boolean(
        value && typeof value === "object" && (value as { ok?: unknown }).ok === true,
      )
      if (healthy)
        OpenAiProvider.structuredProbeCache.set(modelId, this.capabilities(modelId, true))
      return {
        modelId,
        healthy,
        capabilities: healthy ? ["text", "structured_output"] : ["text"],
        ...(response.actualModel === undefined ? {} : { actualModel: response.actualModel }),
      }
    } catch (error) {
      return {
        modelId,
        healthy: false,
        capabilities: ["text"],
        errorCode: this.normalizeError(error).name,
      }
    }
  }

  async healthCheck(signal: AbortSignal): Promise<boolean> {
    return (await this.listModels(signal)).length > 0
  }

  getModelCapabilities(model: string): Promise<AiModelCapabilities | null> {
    return Promise.resolve(OpenAiProvider.structuredProbeCache.get(model) ?? null)
  }

  normalizeError(error: unknown): Error {
    return error instanceof Error ? error : new Error("AI provider returned an unknown error")
  }

  estimateCost(usage: AiProviderUsage, model: string): number | null {
    void usage
    void model
    return null
  }

  getRequestMetadata(response: AiProviderResponse) {
    return { actualModel: response.actualModel, finishReason: response.finishReason }
  }

  private capabilities(model: string, structured: boolean): AiModelCapabilities {
    return {
      id: model,
      promptPrice: 0,
      completionPrice: 0,
      supportedParameters: structured ? ["response_format", "structured_outputs"] : [],
      checkedAt: new Date(),
      structuredOutputs: structured,
      jsonSchema: structured,
      requireParameters: structured,
    }
  }

  private async requestResponsesApi(request: AiProviderRequest): Promise<AiProviderResponse> {
    let response: Response
    try {
      response = await this.fetchImplementation("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: request.model,
          input: request.input.messages.map((message) => ({
            role: message.role,
            content: message.content,
          })),
          max_output_tokens: request.maxOutputTokens,
          temperature: 0,
          ...(request.input.structuredOutput
            ? {
                text: {
                  format: {
                    type: "json_schema",
                    name: request.input.structuredOutput.name,
                    strict: true,
                    schema: request.input.structuredOutput.schema,
                  },
                },
              }
            : {}),
        }),
        signal: request.signal,
      })
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error
      throw new AiRouterError("AI_PROVIDER_UNAVAILABLE", { retryable: true })
    }
    if (response.status === 429)
      throw new AiRouterError("AI_PROVIDER_RATE_LIMITED", { retryable: true, providerStatus: 429 })
    if (response.status === 401 || response.status === 403)
      throw new AiRouterError("AI_PROVIDER_AUTHENTICATION", { providerStatus: response.status })
    if (!response.ok)
      throw new AiRouterError("AI_PROVIDER_UNAVAILABLE", {
        retryable: response.status >= 500,
        providerStatus: response.status,
      })
    const body = (await response.json()) as {
      id?: unknown
      model?: unknown
      status?: unknown
      incomplete_details?: { reason?: unknown }
      usage?: { input_tokens?: unknown; output_tokens?: unknown }
      output?: Array<{
        type?: unknown
        content?: Array<{ type?: unknown; text?: unknown; refusal?: unknown }>
      }>
    }
    if (body.status === "incomplete")
      throw new AiRouterError("AI_OUTPUT_TRUNCATED", {
        finishReason:
          typeof body.incomplete_details?.reason === "string"
            ? body.incomplete_details.reason
            : "incomplete",
      })
    const content = body.output
      ?.flatMap((item) => item.content ?? [])
      .map((part) => (typeof part.text === "string" ? part.text : ""))
      .join("")
    if (body.output?.some((item) => item.content?.some((part) => typeof part.refusal === "string")))
      throw new AiRouterError("AI_PROVIDER_REFUSAL")
    if (!content?.trim()) throw new AiRouterError("AI_EMPTY_RESPONSE")
    const inputTokens =
      typeof body.usage?.input_tokens === "number" ? body.usage.input_tokens : undefined
    const outputTokens =
      typeof body.usage?.output_tokens === "number" ? body.usage.output_tokens : undefined
    return {
      content,
      ...(inputTokens === undefined || outputTokens === undefined
        ? {}
        : { usage: { inputTokens, outputTokens } }),
      ...(typeof body.model === "string" ? { actualModel: body.model } : {}),
      finishReason: body.status === "completed" ? "stop" : null,
      httpStatus: response.status,
      contentType: "string",
      contentLength: content.length,
      responseFormatUsed: request.input.structuredOutput ? "json_schema" : "json_object",
      strictMode: Boolean(request.input.structuredOutput),
      requireParameters: false,
    }
  }
}

export { OpenAiProvider as OpenAIAdapter }
