import { describe, expect, it } from "vitest"
import { z } from "zod"

import {
  AiRouter,
  AiRouterError,
  MockAiProvider,
  type AiRouterConfig,
  type AiUsageStore,
} from "@learn2future/ai/server"

import { shouldUseDeterministicFallback } from "../../apps/web/src/features/ai/deterministic-fallback"

const schema = z.object({ ok: z.literal(true) })
class MemoryUsageStore implements AiUsageStore {
  private readonly requestIds = new Set<string>()

  async hasRequest(requestId: string) {
    return this.requestIds.has(requestId)
  }

  async getUserDailyUsage() {
    return { requestCount: 0, estimatedCostUsd: 0 }
  }

  async getGlobalDailyUsage() {
    return { requestCount: 0, estimatedCostUsd: 0 }
  }

  async record(request: Parameters<AiUsageStore["record"]>[0]) {
    this.requestIds.add(request.requestId)
  }
}

function config(): AiRouterConfig {
  const route = { primary: { provider: "mock", model: "primary" } }
  return {
    routingRules: {
      goal_validation: route,
      interview_generation: route,
      interview_summary: route,
      roadmap_generation: route,
      roadmap_review: route,
      lesson_generation: route,
      practice_generation: route,
      answer_evaluation: route,
      evaluation_review: route,
      hint_generation: route,
    },
    pricing: { pricingVersion: "test", models: {} },
    limits: {
      enabled: true,
      maxUserRequestsPerDay: 100,
      maxOutputTokens: 100,
      maxGlobalDailyBudgetUsd: 100,
      maxEstimatedRequestCostUsd: 1,
      timeoutMs: 10,
    },
  }
}

function request(requestId: string) {
  return {
    userId: "user-1",
    projectId: "project-1",
    taskType: "roadmap_generation" as const,
    requestId,
    input: { messages: [{ role: "user" as const, content: "mock" }] },
    outputSchema: schema,
  }
}

describe("AI Pipeline failure matrix", () => {
  it.each([
    ["timeout", "AI_TIMEOUT", true],
    ["provider unavailable", "AI_PROVIDER_UNAVAILABLE", true],
    ["rate limit", "AI_PROVIDER_RATE_LIMIT", true],
    ["invalid provider response", "AI_PROVIDER_INVALID_RESPONSE", true],
    ["empty content", "AI_EMPTY_RESPONSE", true],
    ["broken JSON", "AI_INVALID_JSON", true],
    ["invalid schema", "AI_SCHEMA_VALIDATION_FAILED", true],
    ["invalid output", "AI_INVALID_OUTPUT", true],
    ["truncated output", "AI_OUTPUT_TRUNCATED", true],
    ["refusal", "AI_PROVIDER_REFUSAL", true],
    ["token limit", "AI_RESPONSE_TOKEN_LIMIT", true],
    ["invalid graph", "AI_ROADMAP_GRAPH_INVALID", true],
    ["disabled", "AI_DISABLED", false],
    ["daily user limit", "AI_USER_DAILY_REQUEST_LIMIT", false],
    ["global budget", "AI_GLOBAL_DAILY_BUDGET_EXCEEDED", false],
    ["duplicate request", "AI_DUPLICATE_REQUEST_ID", false],
    ["provider not configured", "AI_PROVIDER_NOT_CONFIGURED", false],
    ["unauthorized provider", "AI_PROVIDER_UNAUTHORIZED", false],
    ["persistence", "AI_PERSISTENCE_FAILED", false],
  ] as const)("routes %s to deterministic fallback only when permitted", (_name, code, expected) => {
    expect(shouldUseDeterministicFallback(new AiRouterError(code))).toBe(expected)
  })

  it("rejects malformed output before persistence and emits a controlled error", async () => {
    const router = new AiRouter(config(), {
      providers: [new MockAiProvider("mock", async () => ({ content: "{broken" }))],
      usageStore: new MemoryUsageStore(),
    })
    await expect(router.execute(request("broken-json"))).rejects.toMatchObject({ code: "AI_INVALID_JSON" })
  })

  it("rejects a repeated request ID without creating a second provider call", async () => {
    const provider = new MockAiProvider("mock", async () => ({ content: '{"ok":true}' }))
    const router = new AiRouter(config(), { providers: [provider], usageStore: new MemoryUsageStore() })
    await router.execute(request("same-request"))
    await expect(router.execute(request("same-request"))).rejects.toMatchObject({
      code: "AI_DUPLICATE_REQUEST_ID",
    })
    expect(provider.calls).toHaveLength(1)
  })
})
