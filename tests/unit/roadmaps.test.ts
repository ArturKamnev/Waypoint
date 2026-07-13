import { describe, expect, it } from "vitest"

import {
  AI_TASK_TYPES,
  AiRouter,
  MockAiProvider,
  type AiRouterConfig,
  type AiUsageStore,
} from "@learn2future/ai/server"
import { getInitiallyAvailableNodeIds, validateRoadmapGraph } from "@learn2future/core"

import {
  roadmapGenerationOutputSchema,
  validateGeneratedRoadmap,
} from "../../apps/web/src/features/roadmaps/roadmap.schemas"

const nodes = Array.from({ length: 8 }, (_, index) => ({
  temporaryId: `topic-${index + 1}`,
  title: `Topic ${index + 1}`,
  description: `A focused description for topic ${index + 1}.`,
  learningOutcome: `Learner can explain outcome ${index + 1}.`,
  difficulty: index < 3 ? ("beginner" as const) : ("intermediate" as const),
  estimatedMinutes: 60,
  type: index === 0 ? ("foundation" as const) : ("theory" as const),
  orderIndex: index,
}))

const validRoadmap = {
  title: "Python backend roadmap",
  description: "A staged roadmap for a beginner who is learning backend development.",
  estimatedWeeks: 10,
  nodes,
  edges: nodes.slice(1).map((node, index) => ({
    sourceTemporaryId: nodes[index]?.temporaryId ?? "",
    targetTemporaryId: node.temporaryId,
    type: "required" as const,
  })),
}

const usageStore: AiUsageStore = {
  hasRequest: async () => false,
  getUserDailyUsage: async () => ({ requestCount: 0, estimatedCostUsd: 0 }),
  getGlobalDailyUsage: async () => ({ requestCount: 0, estimatedCostUsd: 0 }),
  record: async () => undefined,
}

function routerConfig(): AiRouterConfig {
  const rule = { primary: { provider: "mock", model: "mock" } }
  return {
    routingRules: Object.fromEntries(
      AI_TASK_TYPES.map((task) => [task, rule]),
    ) as AiRouterConfig["routingRules"],
    pricing: { pricingVersion: "test", models: {} },
    limits: {
      enabled: true,
      maxUserRequestsPerDay: 10,
      maxOutputTokens: 1000,
      maxGlobalDailyBudgetUsd: 10,
      maxEstimatedRequestCostUsd: 1,
      timeoutMs: 100,
    },
  }
}

describe("Roadmap Engine contracts", () => {
  it("accepts a valid AI-generated roadmap through the router", async () => {
    const provider = new MockAiProvider("mock", async () => ({
      content: JSON.stringify(validRoadmap),
    }))
    const router = new AiRouter(routerConfig(), { providers: [provider], usageStore })
    const result = await router.execute({
      userId: "user-1",
      projectId: "project-1",
      taskType: "roadmap_generation",
      input: { messages: [{ role: "user", content: "safe prompt" }] },
      outputSchema: roadmapGenerationOutputSchema,
      requestId: "roadmap-generation-1",
    })
    expect(result.data.nodes).toHaveLength(8)
    expect(provider.calls).toHaveLength(1)
  })

  it("rejects invalid AI output before it can be persisted", async () => {
    const provider = new MockAiProvider("mock", async () => ({
      content: JSON.stringify({ ...validRoadmap, nodes: [] }),
    }))
    const router = new AiRouter(routerConfig(), { providers: [provider], usageStore })
    await expect(
      router.execute({
        userId: "user-1",
        taskType: "roadmap_generation",
        input: { messages: [{ role: "user", content: "safe prompt" }] },
        outputSchema: roadmapGenerationOutputSchema,
        requestId: "roadmap-invalid-1",
      }),
    ).rejects.toMatchObject({ code: "AI_SCHEMA_VALIDATION_FAILED" })
  })

  it("accepts JSON wrapped in one markdown fence", async () => {
    const provider = new MockAiProvider("mock", async () => ({
      content: `\uFEFF\n\`\`\`json\n${JSON.stringify(validRoadmap)}\n\`\`\``,
    }))
    const router = new AiRouter(routerConfig(), { providers: [provider], usageStore })
    await expect(router.execute({
      userId: "user-1", taskType: "roadmap_generation",
      input: { messages: [{ role: "user", content: "safe prompt" }] },
      outputSchema: roadmapGenerationOutputSchema, requestId: "roadmap-fence-1",
    })).resolves.toMatchObject({ data: { title: validRoadmap.title } })
  })

  it("uses one structured repair when JSON parses but fails Zod", async () => {
    let calls = 0
    const provider = new MockAiProvider("mock", async () => ({
      content: JSON.stringify(calls++ === 0 ? { ...validRoadmap, nodes: [] } : validRoadmap),
    }))
    const router = new AiRouter(routerConfig(), { providers: [provider], usageStore })
    const result = await router.execute({
      userId: "user-1", taskType: "roadmap_generation",
      input: { messages: [{ role: "user", content: "safe prompt" }] },
      outputSchema: roadmapGenerationOutputSchema, requestId: "roadmap-repair-1",
      repair: { buildInput: () => ({ messages: [{ role: "user", content: "repair only" }] }) },
    })
    expect(result.repairAttempted).toBe(true)
    expect(provider.calls).toHaveLength(2)
  })

  it("does not accept an invalid repair response", async () => {
    const provider = new MockAiProvider("mock", async () => ({
      content: JSON.stringify({ ...validRoadmap, nodes: [] }),
    }))
    const router = new AiRouter(routerConfig(), { providers: [provider], usageStore })
    await expect(router.execute({
      userId: "user-1", taskType: "roadmap_generation",
      input: { messages: [{ role: "user", content: "safe prompt" }] },
      outputSchema: roadmapGenerationOutputSchema, requestId: "roadmap-bad-repair-1",
      repair: { buildInput: () => ({ messages: [{ role: "user", content: "repair only" }] }) },
    })).rejects.toMatchObject({ code: "AI_SCHEMA_VALIDATION_FAILED" })
    expect(provider.calls).toHaveLength(2)
  })

  it("skips an unavailable structured primary and uses openrouter/free fallback", async () => {
    const primary = Object.assign(new MockAiProvider("openrouter", async () => ({
      content: JSON.stringify(validRoadmap),
    })), { isStructuredOutputModelAvailable: async () => false })
    const config = routerConfig()
    config.routingRules.roadmap_generation = {
      primary: { provider: "openrouter", model: "tencent/hy3:free" },
      fallback: { provider: "mock", model: "openrouter/free" },
    }
    const fallback = new MockAiProvider("mock", async () => ({ content: JSON.stringify(validRoadmap) }))
    const router = new AiRouter(config, { providers: [primary, fallback], usageStore })
    const result = await router.execute({
      userId: "user-1", taskType: "roadmap_generation",
      input: { messages: [{ role: "user", content: "safe prompt" }], structuredOutput: { name: "learning_roadmap", strict: true, schema: {} } },
      outputSchema: roadmapGenerationOutputSchema, requestId: "roadmap-fallback-1",
    })
    expect(primary.calls).toHaveLength(0)
    expect(fallback.calls[0]?.model).toBe("openrouter/free")
    expect(result.model).toBe("openrouter/free")
  })

  it("defers graph checks until after the strict transport schema", () => {
    const duplicateNodes = {
      ...validRoadmap,
      nodes: [...nodes.slice(0, 7), { ...nodes[0], temporaryId: "topic-8", orderIndex: 7 }],
    }
    expect(
      roadmapGenerationOutputSchema.safeParse(duplicateNodes).success,
    ).toBe(true)
    expect(validateGeneratedRoadmap(duplicateNodes)).not.toHaveLength(0)
    const missingNode = {
      ...validRoadmap,
      edges: [{ sourceTemporaryId: "topic-1", targetTemporaryId: "missing", type: "required" as const }],
    }
    expect(
      roadmapGenerationOutputSchema.safeParse(missingNode).success,
    ).toBe(true)
    expect(validateGeneratedRoadmap(missingNode)).not.toHaveLength(0)
  })

  it("rejects cyclic required dependencies while allowing a graph edit to be checked", () => {
    const graph = {
      nodes: nodes.map((node) => ({
        id: node.temporaryId,
        title: node.title,
        type: node.type,
        orderIndex: node.orderIndex,
      })),
      edges: [
        { sourceId: "topic-1", targetId: "topic-2", type: "required" as const },
        { sourceId: "topic-2", targetId: "topic-1", type: "required" as const },
      ],
    }
    expect(validateRoadmapGraph(graph).valid).toBe(false)
    const edited = {
      ...graph,
      nodes: [
        ...graph.nodes,
        { id: "custom", title: "Custom topic", type: "practice" as const, orderIndex: 8 },
      ],
      edges: [],
    }
    expect(validateRoadmapGraph(edited, { minNodes: 1 }).valid).toBe(true)
  })

  it("keeps page reads AI-free and only counts the explicit mock generation", async () => {
    const provider = new MockAiProvider("mock", async () => ({
      content: JSON.stringify(validRoadmap),
    }))
    const router = new AiRouter(routerConfig(), { providers: [provider], usageStore })
    const openRoadmapPage = () => ({ title: validRoadmap.title, nodes: validRoadmap.nodes })
    openRoadmapPage()
    openRoadmapPage()
    expect(provider.calls).toHaveLength(0)
    await router.execute({
      userId: "user-1",
      taskType: "roadmap_generation",
      input: { messages: [{ role: "user", content: "explicit generation" }] },
      outputSchema: roadmapGenerationOutputSchema,
      requestId: "roadmap-explicit-1",
    })
    expect(provider.calls).toHaveLength(1)
  })

  it("unlocks every first node without required prerequisites on confirmation", () => {
    const graph = {
      nodes: nodes.map((node) => ({
        id: node.temporaryId,
        title: node.title,
        type: node.type,
        orderIndex: node.orderIndex,
      })),
      edges: [
        { sourceId: "topic-1", targetId: "topic-2", type: "required" as const },
        { sourceId: "topic-1", targetId: "topic-3", type: "recommended" as const },
      ],
    }
    expect(getInitiallyAvailableNodeIds(graph)).toEqual([
      "topic-1",
      "topic-3",
      "topic-4",
      "topic-5",
      "topic-6",
      "topic-7",
      "topic-8",
    ])
  })
})
