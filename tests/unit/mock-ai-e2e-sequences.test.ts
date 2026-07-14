import { describe, expect, it } from "vitest"
import { z } from "zod"

import { AI_TASK_TYPES, AiRouter, MockAiProvider, type AiRouterConfig, type AiUsageStore } from "@learn2future/ai/server"

const output = z.object({ phase: z.string(), run: z.number().int() })
const usage: AiUsageStore = {
  hasRequest: async () => false,
  getUserDailyUsage: async () => ({ requestCount: 0, estimatedCostUsd: 0 }),
  getGlobalDailyUsage: async () => ({ requestCount: 0, estimatedCostUsd: 0 }),
  record: async () => undefined,
}

function config(): AiRouterConfig {
  const route = { primary: { provider: "mock", model: "mock-structured" } }
  return {
    routingRules: Object.fromEntries(AI_TASK_TYPES.map((task) => [task, route])) as AiRouterConfig["routingRules"],
    pricing: { pricingVersion: "mock-e2e", models: {} },
    limits: {
      enabled: true,
      maxUserRequestsPerDay: 1000,
      maxOutputTokens: 100,
      maxGlobalDailyBudgetUsd: 100,
      maxEstimatedRequestCostUsd: 1,
      timeoutMs: 100,
    },
  }
}

describe("Mock AI end-to-end sequences", () => {
  it("completes 10 sequential learner flows without a real AI API", async () => {
    let call = 0
    const provider = new MockAiProvider("mock", async () => ({
      content: JSON.stringify({ phase: "ready", run: Math.floor(call++ / 5) + 1 }),
    }))
    const router = new AiRouter(config(), { providers: [provider], usageStore: usage })
    const pipeline = [
      "goal_validation",
      "interview_generation",
      "interview_summary",
      "roadmap_generation",
      "lesson_generation",
      "practice_generation",
      "answer_evaluation",
      "evaluation_review",
      "hint_generation",
    ] as const

    for (let run = 1; run <= 10; run += 1) {
      for (const taskType of pipeline) {
        const result = await router.execute({
          userId: `mock-user-${run}`,
          projectId: `mock-project-${run}`,
          taskType,
          requestId: `mock-e2e-${run}-${taskType}`,
          input: { messages: [{ role: "user", content: `mock run ${run}` }] },
          outputSchema: output,
        })
        expect(result.data.phase).toBe("ready")
      }
    }
    expect(provider.calls).toHaveLength(90)
  })
})
