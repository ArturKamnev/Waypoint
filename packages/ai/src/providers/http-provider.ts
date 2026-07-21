import { z } from "zod"

import { AiRouterError } from "../errors/ai-error"
import type { AiProviderRequest, AiProviderResponse } from "./provider"

const contentPartSchema = z.object({ text: z.string().optional() }).passthrough()
const completionSchema = z.object({
  model: z.string().optional(),
  choices: z
    .array(
      z.object({
        finish_reason: z.string().nullable().optional(),
        message: z.object({
          content: z.union([z.string(), z.array(contentPartSchema)]).nullable().optional(),
          parsed: z.unknown().optional(),
          refusal: z.string().nullable().optional(),
        }),
      }),
    )
    .min(1),
  usage: z
    .object({
      prompt_tokens: z.number().int().nonnegative().optional(),
      completion_tokens: z.number().int().nonnegative().optional(),
    })
    .optional(),
})

export type FetchImplementation = typeof fetch

/** Build Week uses one explicit OpenRouter model without provider-side routing. */
const BUILD_WEEK_LUNA_MODEL = "openai/gpt-5.6-luna"

export async function requestChatCompletion(
  endpoint: string,
  apiKey: string,
  request: AiProviderRequest,
  fetchImplementation: FetchImplementation,
  additionalHeaders: Record<string, string> = {},
): Promise<AiProviderResponse> {
  let response: Response
  const isBuildWeekSingleModel = request.model === BUILD_WEEK_LUNA_MODEL && !request.models?.length

  try {
    response = await fetchImplementation(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...additionalHeaders,
      },
      body: JSON.stringify({
        model: request.model,
        ...(request.models?.length ? { models: request.models } : {}),
        messages: request.input.messages,
        max_tokens: request.maxOutputTokens,
        ...(isBuildWeekSingleModel ? {} : { temperature: 0 }),
        stream: false,
        response_format: request.input.structuredOutput
          ? {
              type: "json_schema",
              json_schema: {
                name: request.input.structuredOutput.name,
                strict: request.input.structuredOutput.strict,
                schema: request.input.structuredOutput.schema,
              },
            }
          : undefined,
        ...(!isBuildWeekSingleModel && request.input.requireParameters
          ? {
              provider: {
                require_parameters: true,
                // One configured model needs no provider-side fallback routing.
                // Sending both flags with Luna's strict schema yields OpenRouter's
                // "No endpoints found" route-selection response.
                ...(request.models?.length ? { allow_fallbacks: true } : {}),
              },
            }
          : {}),
        ...(!isBuildWeekSingleModel && request.input.responseHealing
          ? { plugins: [{ id: "response-healing" }] }
          : {}),
      }),
      signal: request.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error
    throw new AiRouterError("AI_PROVIDER_UNAVAILABLE", { retryable: true })
  }

  const providerError = response.ok ? undefined : await readProviderError(response)
  if (response.status === 429) {
    throw new AiRouterError("AI_PROVIDER_RATE_LIMITED", { retryable: true, providerStatus: 429, ...providerError })
  }
  if (response.status === 401) {
    throw new AiRouterError("AI_PROVIDER_AUTHENTICATION", { providerStatus: 401, ...providerError })
  }
  if (response.status === 403) {
    throw new AiRouterError("AI_PROVIDER_UNAUTHORIZED", { providerStatus: 403, ...providerError })
  }
  if (response.status === 402) {
    throw new AiRouterError("AI_PROVIDER_PAYMENT_REQUIRED", { providerStatus: 402, ...providerError })
  }
  if (!response.ok) {
    const openRouterErrorCode = providerError?.openRouterErrorCode
    if (
      (response.status === 400 || response.status === 422) &&
      /unsupported.*(schema|response_format|structured)|(?:schema|response_format|structured).*unsupported/iu.test(openRouterErrorCode ?? "")
    ) {
      throw new AiRouterError("AI_PROVIDER_UNSUPPORTED_SCHEMA", {
        providerStatus: response.status,
        ...providerError,
      })
    }
    if (response.status === 400 || response.status === 422) {
      throw new AiRouterError("AI_PROVIDER_REQUEST_INVALID", {
        providerStatus: response.status,
        ...providerError,
      })
    }
    throw new AiRouterError("AI_PROVIDER_UNAVAILABLE", {
      retryable: response.status >= 500,
      providerStatus: response.status,
      ...providerError,
    })
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new AiRouterError("AI_PROVIDER_INVALID_RESPONSE")
  }

  const parsed = completionSchema.safeParse(body)
  if (!parsed.success || !parsed.data.choices[0]) {
    throw new AiRouterError("AI_PROVIDER_INVALID_RESPONSE")
  }

  const choice = parsed.data.choices[0]
  const rawContent = choice.message.content
  const content =
    typeof rawContent === "string"
      ? rawContent
      : Array.isArray(rawContent)
        ? rawContent.map((part) => part.text ?? "").join("")
        : undefined
  const contentType =
    choice.message.parsed !== undefined
      ? "object"
      : typeof rawContent === "string"
        ? "string"
        : Array.isArray(rawContent)
          ? "array"
          : "null"
  if (choice.finish_reason === "length") {
    throw new AiRouterError("AI_OUTPUT_TRUNCATED", {
      ...(parsed.data.model === undefined ? {} : { actualModel: parsed.data.model }),
      finishReason: choice.finish_reason,
      providerStatus: response.status,
      contentType,
      contentLength: content?.length ?? 0,
    })
  }
  if (choice.message.refusal) throw new AiRouterError("AI_PROVIDER_REFUSAL")
  if (choice.message.parsed === undefined && !content?.trim()) {
    throw new AiRouterError("AI_EMPTY_RESPONSE")
  }

  const usage = parsed.data.usage
  if (usage?.prompt_tokens === undefined || usage.completion_tokens === undefined) {
    return {
      ...(content === undefined ? {} : { content }),
      ...(choice.message.parsed === undefined ? {} : { structuredOutput: choice.message.parsed }),
      actualModel: parsed.data.model,
      finishReason: choice.finish_reason,
      httpStatus: response.status,
      contentType,
      contentLength: content?.length ?? 0,
      responseFormatUsed: request.input.structuredOutput ? "json_schema" : "json_object",
      strictMode: Boolean(request.input.structuredOutput?.strict),
      requireParameters: Boolean(request.input.requireParameters),
    }
  }

  return {
    ...(content === undefined ? {} : { content }),
    ...(choice.message.parsed === undefined ? {} : { structuredOutput: choice.message.parsed }),
    usage: { inputTokens: usage.prompt_tokens, outputTokens: usage.completion_tokens },
    actualModel: parsed.data.model,
    finishReason: choice.finish_reason,
    httpStatus: response.status,
    contentType,
    contentLength: content?.length ?? 0,
    responseFormatUsed: request.input.structuredOutput ? "json_schema" : "json_object",
    strictMode: Boolean(request.input.structuredOutput?.strict),
    requireParameters: Boolean(request.input.requireParameters),
  }
}

async function readProviderError(response: Response) {
  try {
    const body = await response.clone().json() as { error?: { code?: unknown; message?: unknown; metadata?: unknown } }
    return {
      ...(typeof body.error?.code === "string"
        ? { openRouterErrorCode: body.error.code.slice(0, 120) }
        : {}),
      ...(typeof body.error?.message === "string"
        ? { openRouterErrorMessage: body.error.message.replace(/\s+/gu, " ").slice(0, 500) }
        : {}),
    }
  } catch {
    return {}
  }
}
