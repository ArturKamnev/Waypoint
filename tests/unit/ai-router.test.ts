import { readFileSync } from "node:fs"

import { describe, expect, it } from "vitest"
import { z } from "zod"

import {
  AiRouter,
  AiRouterError,
  MockAiProvider,
  calculateEstimatedCostUsd,
  createAiRouterConfig,
  parseAiEnvironment,
  type AiRequestLog,
  type AiRouterConfig,
  type AiUsageStore,
  type AiUsageSummary,
  normalizeAiModelCapabilities,
} from "@learn2future/ai/server"

const outputSchema = z.object({ answer: z.string().min(1) })

class MemoryUsageStore implements AiUsageStore {
  readonly records: AiRequestLog[] = []

  async hasRequest(requestId: string) {
    return this.records.some((record) => record.requestId === requestId)
  }

  async getUserDailyUsage(userId: string, dayStart: Date): Promise<AiUsageSummary> {
    return this.summarize(
      this.records.filter((record) => record.userId === userId),
      dayStart,
    )
  }

  async getGlobalDailyUsage(dayStart: Date): Promise<AiUsageSummary> {
    return this.summarize(this.records, dayStart)
  }

  async record(request: AiRequestLog) {
    if (await this.hasRequest(request.requestId)) throw new Error("duplicate request")
    this.records.push(request)
  }

  private summarize(records: readonly AiRequestLog[], dayStart: Date): AiUsageSummary {
    const daily = records.filter((record) => record.createdAt >= dayStart)
    return {
      requestCount: daily.length,
      estimatedCostUsd: daily.reduce((total, record) => total + record.estimatedCostUsd, 0),
    }
  }
}

function createConfig(overrides: Partial<AiRouterConfig["limits"]> = {}): AiRouterConfig {
  const primary = { provider: "openrouter", model: "primary-model" }
  return {
    routingRules: {
      goal_validation: { primary },
      interview_generation: { primary },
      interview_summary: { primary },
      roadmap_generation: { primary },
      roadmap_review: { primary },
      lesson_generation: { primary },
      practice_generation: { primary },
      answer_evaluation: { primary },
      evaluation_review: { primary },
      hint_generation: { primary },
    },
    pricing: {
      pricingVersion: "test-v1",
      models: {
        "openrouter:primary-model": {
          inputUsdPerMillionTokens: 1,
          outputUsdPerMillionTokens: 2,
        },
        "openai:fallback-model": {
          inputUsdPerMillionTokens: 3,
          outputUsdPerMillionTokens: 4,
        },
      },
    },
    limits: {
      enabled: true,
      maxUserRequestsPerDay: 10,
      maxOutputTokens: 500,
      maxGlobalDailyBudgetUsd: 10,
      maxEstimatedRequestCostUsd: 0.5,
      timeoutMs: 100,
      ...overrides,
    },
  }
}

function createRequest(requestId: string) {
  return {
    userId: "user-1",
    taskType: "goal_validation" as const,
    requestId,
    input: { messages: [{ role: "user" as const, content: "Validate a learning goal." }] },
    outputSchema,
  }
}

function successProvider(name: string, modelAnswer = "Valid goal") {
  return new MockAiProvider(name, async () => ({
    content: JSON.stringify({ answer: modelAnswer }),
    usage: { inputTokens: 100, outputTokens: 50 },
  }))
}

describe("AI Router", () => {
  it("normalizes structured capability aliases to the canonical registry vocabulary", () => {
    expect(normalizeAiModelCapabilities(["text", "json_schema", "structuredOutput"])).toEqual([
      "text",
      "structured_output",
    ])
  })

  it("accepts a healthy registered Hy3 structured model without a stale catalogue lookup", async () => {
    const config = createConfig()
    config.routingRules.goal_validation = {
      primary: {
        provider: "openrouter",
        model: "tencent/hy3",
        modelDatabaseId: "ad9c027a-31e4-4087-870a-e2e86b8078ac",
        registeredCapabilities: ["text", "structured_output", "production_allowed"],
        supportsStructuredOutput: true,
        healthStatus: "healthy",
        usageScope: "production",
      },
    }
    const provider = successProvider("openrouter")
    const router = new AiRouter(config, { providers: [provider], usageStore: new MemoryUsageStore() })

    await expect(router.execute({
      ...createRequest("registered-hy3"),
      input: {
        messages: [{ role: "user", content: "safe prompt" }],
        structuredOutput: { name: "answer", strict: true, schema: { type: "object" } },
      },
    })).resolves.toMatchObject({ model: "tencent/hy3" })
    expect(provider.calls).toHaveLength(1)
  })

  it("rejects a registered text-only model without issuing another request", async () => {
    const config = createConfig()
    config.routingRules.goal_validation = {
      primary: {
        provider: "openrouter",
        model: "nvidia/nemotron-3-super-120b-a12b",
        registeredCapabilities: ["text", "production_allowed"],
        supportsStructuredOutput: false,
        healthStatus: "healthy",
        usageScope: "production",
      },
      fallback: { provider: "openai", model: "fallback-model" },
    }
    const primary = successProvider("openrouter")
    const fallback = successProvider("openai")
    const router = new AiRouter(config, { providers: [primary, fallback], usageStore: new MemoryUsageStore() })

    await expect(router.execute({
      ...createRequest("nemotron-fallback"),
      input: {
        messages: [{ role: "user", content: "safe prompt" }],
        structuredOutput: { name: "answer", strict: true, schema: { type: "object" } },
      },
    })).rejects.toMatchObject({ code: "AI_MODEL_CAPABILITY_MISMATCH" })
    expect(primary.calls).toHaveLength(0)
    expect(fallback.calls).toHaveLength(0)
  })
  it("selects the configured model for a task", async () => {
    const store = new MemoryUsageStore()
    const provider = successProvider("openrouter")
    const router = new AiRouter(createConfig(), { providers: [provider], usageStore: store })

    const result = await router.execute(createRequest("selection-1"))

    expect(provider.calls).toHaveLength(1)
    expect(provider.calls[0]?.model).toBe("primary-model")
    expect(result.model).toBe("primary-model")
  })

  it("keeps Hunyuan out of the structured pool and uses it only for text", () => {
    const config = createAiRouterConfig(
      parseAiEnvironment({ AI_PROVIDER_MODE: "openrouter_free", AI_KILL_SWITCH: "false" }),
    )

    for (const taskType of Object.keys(config.routingRules)) {
      const rule = config.routingRules[taskType as keyof typeof config.routingRules]
      expect(rule.primary).toEqual({
        provider: "openrouter",
        model: ["goal_validation", "interview_generation", "interview_summary", "roadmap_generation", "roadmap_review", "lesson_generation", "practice_generation", "answer_evaluation", "evaluation_review"].includes(taskType)
          ? "nvidia/nemotron-3-super-120b-a12b:free"
          : "tencent/hunyuan-a13b-instruct:free",
      })
      expect(rule.fallback).toEqual({
        provider: "openrouter",
        model: ["goal_validation", "interview_generation", "interview_summary", "roadmap_generation", "roadmap_review", "lesson_generation", "practice_generation", "answer_evaluation", "evaluation_review"].includes(taskType)
          ? "openrouter/free"
          : "openrouter/free",
      })
    }
    expect(config.pricing.models["openrouter:openrouter/free"]).toMatchObject({
      inputUsdPerMillionTokens: 0,
      outputUsdPerMillionTokens: 0,
    })
  })

  it("keeps the approved Build Week Luna route structurally available without a catalogue lookup", () => {
    const config = createAiRouterConfig(
      parseAiEnvironment({ AI_BUILD_WEEK_MODE: "true", AI_PROVIDER_MODE: "openrouter_free" }),
    )

    expect(config.routingRules.practice_generation.primary).toMatchObject({
      provider: "openrouter",
      model: "openai/gpt-5.6-luna",
      registeredCapabilities: ["text", "structured_output", "production_allowed"],
      supportsStructuredOutput: true,
      healthStatus: "healthy",
      usageScope: "production",
    })
  })

  it("never promotes the free router to a critical structured-task primary", () => {
    const environment = parseAiEnvironment({
      AI_PROVIDER_MODE: "openrouter_free",
      OPENROUTER_ROADMAP_PRIMARY_MODEL: "openrouter/free",
      OPENROUTER_FREE_ROUTER_MODEL: "openrouter/free",
    })
    const config = createAiRouterConfig(environment)
    expect(config.routingRules.roadmap_generation.primary.model).toBe("nvidia/nemotron-3-super-120b-a12b:free")
    expect(config.routingRules.lesson_generation.primary.model).toBe("nvidia/nemotron-3-super-120b-a12b:free")
    expect(config.routingRules.practice_generation.primary.model).toBe("nvidia/nemotron-3-super-120b-a12b:free")
    expect(config.routingRules.answer_evaluation.primary.model).toBe("nvidia/nemotron-3-super-120b-a12b:free")
    expect(config.routingRules.goal_validation.primary.model).toBe("nvidia/nemotron-3-super-120b-a12b:free")
  })

  it("returns a validated structured response", async () => {
    const router = new AiRouter(createConfig(), {
      providers: [successProvider("openrouter")],
      usageStore: new MemoryUsageStore(),
    })

    await expect(router.execute(createRequest("structured-1"))).resolves.toMatchObject({
      data: { answer: "Valid goal" },
      provider: "openrouter",
      inputTokens: 100,
      outputTokens: 50,
    })
  })

  it("rejects an AI response that does not satisfy the Zod schema", async () => {
    const router = new AiRouter(createConfig(), {
      providers: [new MockAiProvider("openrouter", async () => ({ content: '{"answer":""}' }))],
      usageStore: new MemoryUsageStore(),
    })

    await expect(router.execute(createRequest("invalid-output-1"))).rejects.toMatchObject({
      code: "AI_SCHEMA_VALIDATION_FAILED",
    } satisfies Partial<AiRouterError>)
  })

  it("emits safe metadata when an AI operation fails", async () => {
    const events: Array<{ event: string; errorCode?: string; providerStatus?: number }> = []
    const router = new AiRouter(createConfig(), {
      providers: [
        new MockAiProvider("openrouter", async () => {
          throw new AiRouterError("AI_PROVIDER_PAYMENT_REQUIRED", { providerStatus: 402 })
        }),
      ],
      usageStore: new MemoryUsageStore(),
      logger: {
        info(entry) {
          events.push(entry)
        },
        error(entry) {
          events.push(entry)
        },
      },
    })

    await expect(router.execute(createRequest("logged-failure-1"))).rejects.toMatchObject({
      code: "AI_PROVIDER_PAYMENT_REQUIRED",
    })
    expect(events.at(-1)).toMatchObject({
      event: "failed",
      errorCode: "AI_PROVIDER_PAYMENT_REQUIRED",
      providerStatus: 402,
    })
  })

  it("still emits a runtime failure event when AI usage persistence is unavailable", async () => {
    const events: Array<{ event: string; errorCode?: string }> = []
    const router = new AiRouter(createConfig(), {
      providers: [successProvider("openrouter")],
      usageStore: {
        hasRequest: async () => false,
        getUserDailyUsage: async () => ({ requestCount: 0, estimatedCostUsd: 0 }),
        getGlobalDailyUsage: async () => ({ requestCount: 0, estimatedCostUsd: 0 }),
        record: async () => {
          throw new Error("usage store unavailable")
        },
      },
      logger: {
        info(entry) {
          events.push(entry)
        },
        error(entry) {
          events.push(entry)
        },
      },
    })

    await expect(router.execute(createRequest("usage-log-failure-1"))).rejects.toMatchObject({
      code: "AI_USAGE_LOG_FAILED",
    })
    expect(events.at(-1)).toMatchObject({ event: "failed", errorCode: "AI_USAGE_LOG_FAILED" })
  })

  it("times out a provider that does not resolve", async () => {
    const router = new AiRouter(createConfig({ timeoutMs: 5 }), {
      providers: [
        new MockAiProvider("openrouter", async () => new Promise<never>(() => undefined)),
      ],
      usageStore: new MemoryUsageStore(),
    })

    await expect(router.execute(createRequest("timeout-1"))).rejects.toMatchObject({
      code: "AI_TIMEOUT",
    })
  })

  it("does not retry a learner action after a provider failure", async () => {
    const config = createConfig()
    config.routingRules.goal_validation = {
      primary: { provider: "openrouter", model: "primary-model" },
      fallback: { provider: "openai", model: "fallback-model" },
    }
    const unavailable = new MockAiProvider("openrouter", async () => {
      throw new AiRouterError("AI_PROVIDER_UNAVAILABLE", { retryable: true })
    })
    const fallback = successProvider("openai", "Fallback result")
    const router = new AiRouter(config, {
      providers: [unavailable, fallback],
      usageStore: new MemoryUsageStore(),
    })

    await expect(router.execute(createRequest("fallback-1"))).rejects.toMatchObject({
      code: "AI_PROVIDER_UNAVAILABLE",
    })

    expect(unavailable.calls).toHaveLength(1)
    expect(fallback.calls).toHaveLength(0)
  })

  it("keeps structured fallback selection inside one OpenRouter request", async () => {
    const config = createConfig()
    config.reliabilityMode = "free_alpha"
    config.routingRules.practice_generation = {
      primary: { provider: "openrouter", model: "nvidia/nemotron-3-super-120b-a12b:free" },
      fallback: { provider: "openrouter", model: "tencent/hunyuan-a13b-instruct:free" },
      fallbacks: [{ provider: "openrouter", model: "openrouter/free" }],
    }
    const calls: string[] = []
    const events: Array<{ event: string; model: string; normalizedErrorCode?: string }> = []
    const provider = {
      name: "openrouter",
      async complete(request: { model: string }) {
        calls.push(request.model)
        if (request.model === "nvidia/nemotron-3-super-120b-a12b:free")
          throw new AiRouterError("AI_PROVIDER_UNAVAILABLE", { retryable: true, providerStatus: 503 })
        return { content: '{"answer":"Fallback result"}' }
      },
      async getModelCapabilities(model: string) {
        const compatible = model !== "tencent/hunyuan-a13b-instruct:free"
        return {
          id: model,
          promptPrice: 0,
          completionPrice: 0,
          supportedParameters: compatible ? ["response_format", "structured_outputs"] : ["response_format"],
          checkedAt: new Date(),
          structuredOutputs: compatible,
          jsonSchema: true,
          requireParameters: true,
        }
      },
    }
    const router = new AiRouter(config, {
      providers: [provider],
      usageStore: new MemoryUsageStore(),
      logger: { info(entry) { events.push(entry) }, error(entry) { events.push(entry) } },
    })

    await expect(router.execute({
      ...createRequest("nemotron-hunyuan-regression"),
      taskType: "practice_generation",
      input: {
        messages: [{ role: "user", content: "safe prompt" }],
        structuredOutput: { name: "practice", strict: true, schema: { type: "object" } },
      },
    })).rejects.toMatchObject({ code: "AI_PROVIDER_UNAVAILABLE" })

    expect(calls).toEqual(["nvidia/nemotron-3-super-120b-a12b:free"])
    expect(events).not.toContainEqual(expect.objectContaining({ event: "ai_attempt_started", model: "openrouter/free" }))
  })

  it("rejects invalid JSON without a repair or retry request", async () => {
    const config = createConfig()
    config.routingRules.goal_validation = {
      primary: { provider: "openrouter", model: "primary-model" },
      fallback: { provider: "openai", model: "fallback-model" },
    }
    const invalid = new MockAiProvider("openrouter", async () => ({ content: "not-json" }))
    const fallback = successProvider("openai", "Recovered")
    const router = new AiRouter(config, { providers: [invalid, fallback], usageStore: new MemoryUsageStore() })

    await expect(router.execute(createRequest("repair-then-fallback"))).rejects.toMatchObject({ code: "AI_INVALID_JSON" })
    expect(invalid.calls).toHaveLength(1)
    expect(fallback.calls).toHaveLength(0)
  })

  it("does not retry after a runtime unsupported-schema response", async () => {
    const config = createConfig()
    config.routingRules.goal_validation = {
      primary: { provider: "openrouter", model: "schema-rejected-model" },
      fallback: { provider: "openai", model: "fallback-model" },
    }
    const rejected = new MockAiProvider("openrouter", async () => {
      throw new AiRouterError("AI_PROVIDER_UNSUPPORTED_SCHEMA", { providerStatus: 400 })
    })
    const fallback = successProvider("openai", "Recovered")
    const router = new AiRouter(config, { providers: [rejected, fallback], usageStore: new MemoryUsageStore() })

    await expect(router.execute(createRequest("runtime-schema-rejection"))).rejects.toMatchObject({
      code: "AI_PROVIDER_UNSUPPORTED_SCHEMA",
    })
    expect(rejected.calls).toHaveLength(1)
    expect(fallback.calls).toHaveLength(0)
  })

  it("blocks a user who has reached the daily request limit", async () => {
    const store = new MemoryUsageStore()
    await store.record({
      requestId: "earlier-request",
      userId: "user-1",
      taskType: "goal_validation",
      provider: "openrouter",
      model: "primary-model",
      status: "success",
      inputTokens: 1,
      outputTokens: 1,
      estimatedCostUsd: 0,
      latencyMs: 1,
      pricingVersion: "test-v1",
      createdAt: new Date(),
    })
    const router = new AiRouter(createConfig({ maxUserRequestsPerDay: 1 }), {
      providers: [successProvider("openrouter")],
      usageStore: store,
    })

    await expect(router.execute(createRequest("limit-1"))).rejects.toMatchObject({
      code: "AI_USER_DAILY_REQUEST_LIMIT",
    })
  })

  it("honors the global emergency kill switch", async () => {
    const router = new AiRouter(createConfig({ enabled: false }), {
      providers: [successProvider("openrouter")],
      usageStore: new MemoryUsageStore(),
    })

    await expect(router.execute(createRequest("kill-switch-1"))).rejects.toMatchObject({
      code: "AI_DISABLED",
    })
  })

  it("rejects a repeated request ID without calling a provider again", async () => {
    const provider = successProvider("openrouter")
    const router = new AiRouter(createConfig(), {
      providers: [provider],
      usageStore: new MemoryUsageStore(),
    })
    const request = createRequest("duplicate-1")

    await router.execute(request)

    await expect(router.execute(request)).rejects.toMatchObject({ code: "AI_DUPLICATE_REQUEST_ID" })
    expect(provider.calls).toHaveLength(1)
  })

  it("calculates model cost from separate input and output prices", () => {
    expect(
      calculateEstimatedCostUsd(1_000_000, 500_000, {
        inputUsdPerMillionTokens: 2,
        outputUsdPerMillionTokens: 4,
      }),
    ).toBe(4)
  })

  it("records usage without retaining prompts or model responses", async () => {
    const store = new MemoryUsageStore()
    const router = new AiRouter(createConfig(), {
      providers: [successProvider("openrouter")],
      usageStore: store,
    })

    await router.execute(createRequest("usage-1"))

    expect(store.records).toHaveLength(1)
    expect(store.records[0]).toMatchObject({
      requestId: "usage-1",
      status: "success",
      inputTokens: 100,
      outputTokens: 50,
      estimatedCostUsd: 0.0002,
    })
    expect(store.records[0]).not.toHaveProperty("input")
    expect(store.records[0]).not.toHaveProperty("content")
  })

  it("keeps secret configuration behind a server-only entry point", () => {
    const serverEntry = readFileSync(
      new URL("../../packages/ai/src/server.ts", import.meta.url),
      "utf8",
    )
    const publicEntry = readFileSync(
      new URL("../../packages/ai/src/index.ts", import.meta.url),
      "utf8",
    )

    expect(serverEntry).toContain('import "server-only"')
    expect(serverEntry).toContain("OPENAI_API_KEY")
    expect(serverEntry).not.toContain("NEXT_PUBLIC_")
    expect(publicEntry).not.toContain("createAiRouterFromEnvironment")
  })
})
