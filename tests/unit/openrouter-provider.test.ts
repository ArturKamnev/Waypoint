import { describe, expect, it } from "vitest"

import { AiRouterError, OpenAiProvider, OpenRouterProvider } from "@learn2future/ai/server"

const structuredInput = {
  messages: [{ role: "user" as const, content: "safe test" }],
  structuredOutput: {
    name: "learning_roadmap",
    strict: true as const,
    schema: {
      type: "object",
      additionalProperties: false,
      required: ["answer"],
      properties: { answer: { type: "string" } },
    },
  },
  requireParameters: true,
  responseHealing: true,
}

function providerWithBody(body: unknown, status = 200) {
  const calls: RequestInit[] = []
  const provider = new OpenRouterProvider("not-a-real-key", async (_url, init) => {
    calls.push(init ?? {})
    return new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  })
  return { provider, calls }
}

const request = (input = structuredInput) => ({
  model: "openrouter/free",
  input,
  maxOutputTokens: 500,
  signal: new AbortController().signal,
})

describe("OpenRouter structured-output adapter", () => {
  it("sends strict JSON Schema, required provider parameters, and response healing", async () => {
    const { provider, calls } = providerWithBody({
      model: "provider/actual-free",
      choices: [{ finish_reason: "stop", message: { content: '{"answer":"ok"}' } }],
    })

    const response = await provider.complete(request())
    const body = JSON.parse(String(calls[0]?.body)) as Record<string, unknown>
    expect(body.response_format).toMatchObject({
      type: "json_schema",
      json_schema: { name: "learning_roadmap", strict: true },
    })
    expect(body.provider).toEqual({ require_parameters: true })
    expect(body.plugins).toEqual([{ id: "response-healing" }])
    expect(response).toMatchObject({ actualModel: "provider/actual-free", contentType: "string" })
  })

  it("normalizes a content-parts array without parsing the HTTP response itself", async () => {
    const { provider } = providerWithBody({
      model: "provider/actual-free",
      choices: [
        {
          finish_reason: "stop",
          message: { content: [{ text: '{"answer":' }, { text: '"ok"}' }] },
        },
      ],
    })
    await expect(provider.complete(request())).resolves.toMatchObject({
      content: '{"answer":"ok"}',
      contentType: "array",
      contentLength: 15,
    })
  })

  it("rejects empty content and a truncated completion distinctly", async () => {
    const empty = providerWithBody({
      choices: [{ finish_reason: "stop", message: { content: null } }],
    }).provider
    await expect(empty.complete(request())).rejects.toMatchObject({
      code: "AI_EMPTY_RESPONSE",
    } satisfies Partial<AiRouterError>)

    const truncated = providerWithBody({
      choices: [{ finish_reason: "length", message: { content: '{"answer":"' } }],
    }).provider
    await expect(truncated.complete(request())).rejects.toMatchObject({
      code: "AI_OUTPUT_TRUNCATED",
      finishReason: "length",
      contentType: "string",
      contentLength: 11,
    } satisfies Partial<AiRouterError>)
  })

  it("uses the exact endpoint entry from the documented model catalogue", async () => {
    let requestedUrl = ""
    const provider = new OpenRouterProvider("not-a-real-key", async (url) => {
      requestedUrl = String(url)
      return new Response(
        JSON.stringify({
          data: [
            {
              id: "nvidia/nemotron-3-super-120b-a12b:free",
              pricing: { prompt: "0", completion: "0" },
              supported_parameters: ["structured_outputs", "response_format"],
              context_length: 32_000,
              top_provider: { max_completion_tokens: 4_000 },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )
    })
    await expect(
      provider.isStructuredOutputModelAvailable(
        "nvidia/nemotron-3-super-120b-a12b:free",
        new AbortController().signal,
      ),
    ).resolves.toBe(true)
    expect(requestedUrl).toBe("https://openrouter.ai/api/v1/models")
  })

  it("classifies a runtime unsupported schema response without calling it an invalid response", async () => {
    const { provider } = providerWithBody(
      { error: { code: "unsupported_response_format_schema" } },
      400,
    )
    await expect(provider.complete(request())).rejects.toMatchObject({
      code: "AI_PROVIDER_UNSUPPORTED_SCHEMA",
      openRouterErrorCode: "unsupported_response_format_schema",
    } satisfies Partial<AiRouterError>)
  })

  it("classifies authentication and request-contract failures without marking them unavailable", async () => {
    const { provider } = providerWithBody({ error: { code: "invalid_api_key" } }, 401)
    await expect(provider.complete(request())).rejects.toMatchObject({
      code: "AI_PROVIDER_AUTHENTICATION",
      providerStatus: 401,
    } satisfies Partial<AiRouterError>)

    const invalidRequest = providerWithBody(
      { error: { code: "invalid_parameters", message: "response_format is invalid" } },
      400,
    ).provider
    await expect(invalidRequest.complete(request())).rejects.toMatchObject({
      code: "AI_PROVIDER_REQUEST_INVALID",
      providerStatus: 400,
      openRouterErrorCode: "invalid_parameters",
      openRouterErrorMessage: "response_format is invalid",
    } satisfies Partial<AiRouterError>)
  })

  it("uses Luna's minimal single-model contract", async () => {
    const { provider, calls } = providerWithBody({
      model: "openai/gpt-5.6-luna",
      choices: [{ finish_reason: "stop", message: { content: '{\"answer\":\"ok\"}' } }],
    })
    await provider.complete({ ...request(), model: "openai/gpt-5.6-luna" })
    const body = JSON.parse(String(calls[0]?.body)) as Record<string, unknown>
    expect(body).toMatchObject({ model: "openai/gpt-5.6-luna", stream: false })
    expect(body).not.toHaveProperty("provider")
    expect(body).not.toHaveProperty("plugins")
    expect(body).not.toHaveProperty("temperature")
  })
})

describe("OpenAI Responses adapter", () => {
  it("uses the official Responses endpoint with strict JSON Schema", async () => {
    let requestedUrl = ""
    const calls: RequestInit[] = []
    const provider = new OpenAiProvider("not-a-real-key", async (url, init) => {
      requestedUrl = String(url)
      calls.push(init ?? {})
      const requestBody = JSON.parse(String(init?.body)) as {
        text?: { format?: { name?: string } }
      }
      const isProbe = requestBody.text?.format?.name === "capability_probe"
      return new Response(
        JSON.stringify({
          id: "resp_123",
          model: "gpt-4.1-2025-04-14",
          status: "completed",
          output: [
            {
              type: "message",
              content: [{ type: "output_text", text: isProbe ? '{"ok":true}' : '{"answer":"ok"}' }],
            },
          ],
          usage: { input_tokens: 8, output_tokens: 5 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      )
    })

    await expect(
      provider.getModelCapabilities("gpt-4.1-2025-04-14", new AbortController().signal),
    ).resolves.toBeNull()
    await expect(provider.complete(request())).resolves.toMatchObject({
      actualModel: "gpt-4.1-2025-04-14",
      content: '{"answer":"ok"}',
    })
    const body = JSON.parse(String(calls[0]?.body)) as Record<string, unknown>
    expect(requestedUrl).toBe("https://api.openai.com/v1/responses")
    expect(body.text).toMatchObject({ format: { type: "json_schema", strict: true } })
    expect(body).not.toHaveProperty("messages")

    await expect(
      provider.probeModel(
        "gpt-4.1-2025-04-14",
        ["text", "structured_output"],
        new AbortController().signal,
      ),
    ).resolves.toMatchObject({ healthy: true })
    await expect(
      provider.getModelCapabilities("gpt-4.1-2025-04-14", new AbortController().signal),
    ).resolves.toMatchObject({ structuredOutputs: true })
  })
})
