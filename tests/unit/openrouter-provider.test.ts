import { describe, expect, it } from "vitest"

import { AiRouterError, OpenRouterProvider } from "@learn2future/ai/server"

const structuredInput = {
  messages: [{ role: "user" as const, content: "safe test" }],
  structuredOutput: {
    name: "learning_roadmap",
    strict: true as const,
    schema: { type: "object", additionalProperties: false, required: ["answer"], properties: { answer: { type: "string" } } },
  },
  requireParameters: true,
  responseHealing: true,
}

function providerWithBody(body: unknown, status = 200) {
  const calls: RequestInit[] = []
  const provider = new OpenRouterProvider("not-a-real-key", async (_url, init) => {
    calls.push(init ?? {})
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })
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
      choices: [{ finish_reason: "stop", message: { content: [{ text: "{\"answer\":" }, { text: "\"ok\"}" }] } }],
    })
    await expect(provider.complete(request())).resolves.toMatchObject({
      content: '{"answer":"ok"}', contentType: "array", contentLength: 15,
    })
  })

  it("rejects empty content and a truncated completion distinctly", async () => {
    const empty = providerWithBody({ choices: [{ finish_reason: "stop", message: { content: null } }] }).provider
    await expect(empty.complete(request())).rejects.toMatchObject({ code: "AI_PROVIDER_INVALID_RESPONSE" } satisfies Partial<AiRouterError>)

    const truncated = providerWithBody({ choices: [{ finish_reason: "length", message: { content: "{\"answer\":\"" } }] }).provider
    await expect(truncated.complete(request())).rejects.toMatchObject({ code: "AI_OUTPUT_TRUNCATED" } satisfies Partial<AiRouterError>)
  })
})
