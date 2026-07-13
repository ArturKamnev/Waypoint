import { z } from "zod"

import { AiRouterError } from "../errors/ai-error"
import type { AiProviderRequest, AiProviderResponse } from "./provider"

const completionSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.string().nullable().optional() }),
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

export async function requestChatCompletion(
  endpoint: string,
  apiKey: string,
  request: AiProviderRequest,
  fetchImplementation: FetchImplementation,
  additionalHeaders: Record<string, string> = {},
): Promise<AiProviderResponse> {
  let response: Response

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
        messages: request.input.messages,
        max_tokens: request.maxOutputTokens,
        temperature: 0,
        response_format: { type: "json_object" },
      }),
      signal: request.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error
    throw new AiRouterError("AI_PROVIDER_UNAVAILABLE", { retryable: true })
  }

  if (response.status === 429) {
    throw new AiRouterError("AI_PROVIDER_RATE_LIMIT", { retryable: true, providerStatus: 429 })
  }
  if (response.status === 401 || response.status === 403) {
    throw new AiRouterError("AI_PROVIDER_AUTHENTICATION", { providerStatus: response.status })
  }
  if (response.status === 402) {
    throw new AiRouterError("AI_PROVIDER_PAYMENT_REQUIRED", { providerStatus: 402 })
  }
  if (!response.ok) {
    throw new AiRouterError("AI_PROVIDER_UNAVAILABLE", {
      retryable: response.status >= 500,
      providerStatus: response.status,
    })
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    throw new AiRouterError("AI_PROVIDER_INVALID_RESPONSE")
  }

  const parsed = completionSchema.safeParse(body)
  if (!parsed.success || !parsed.data.choices[0]?.message.content) {
    throw new AiRouterError("AI_PROVIDER_INVALID_RESPONSE")
  }

  const usage = parsed.data.usage
  if (usage?.prompt_tokens === undefined || usage.completion_tokens === undefined) {
    return { content: parsed.data.choices[0].message.content }
  }

  return {
    content: parsed.data.choices[0].message.content,
    usage: { inputTokens: usage.prompt_tokens, outputTokens: usage.completion_tokens },
  }
}
