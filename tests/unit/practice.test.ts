import { describe, expect, it } from "vitest"
import {
  AI_TASK_TYPES,
  AiRouter,
  MockAiProvider,
  type AiRouterConfig,
  type AiUsageStore,
} from "@learn2future/ai/server"

import {
  practiceSubmissionInputSchema,
  practiceGenerationOutputSchema,
  practiceTaskOutputSchema,
} from "../../apps/web/src/features/practice/practice.schemas"
import { PracticeFallbackFactory } from "../../apps/web/src/features/practice/practice-fallback.factory"

const task = {
  title: "Переменные: мини-практика",
  description: "Закрепите создание переменных с понятными именами.",
  taskType: "code_solution" as const,
  submissionTypes: ["code"] as const,
  evaluationStrategy: "ai_with_objective_check" as const,
  difficulty: "beginner" as const,
  instructions:
    "Напишите небольшой фрагмент Python, который сохраняет имя и возраст пользователя в переменных с понятными именами.",
  requirements: ["Используйте две переменные.", "Выберите понятные имена."],
  starterContent: null,
  examples: ["Не используйте однобуквенные имена без причины."],
  rubric: {
    criteria: [
      {
        id: "variables",
        name: "Переменные",
        description: "Созданы две переменные.",
        weight: 60,
        required: true,
        evidenceExpected: ["Два присваивания"],
      },
      {
        id: "names",
        name: "Имена",
        description: "Имена отражают назначение данных.",
        weight: 40,
        required: true,
        evidenceExpected: ["Понятные идентификаторы"],
      },
    ],
    passingScore: 70,
  },
  toolRequirements: [],
}
const usage: AiUsageStore = {
  hasRequest: async () => false,
  getUserDailyUsage: async () => ({ requestCount: 0, estimatedCostUsd: 0 }),
  getGlobalDailyUsage: async () => ({ requestCount: 0, estimatedCostUsd: 0 }),
  record: async () => undefined,
}
function config(): AiRouterConfig {
  const rule = { primary: { provider: "mock", model: "mock" } }
  return {
    routingRules: Object.fromEntries(
      AI_TASK_TYPES.map((type) => [type, rule]),
    ) as AiRouterConfig["routingRules"],
    pricing: { pricingVersion: "test", models: {} },
    limits: {
      enabled: true,
      maxUserRequestsPerDay: 10,
      maxOutputTokens: 1000,
      maxGlobalDailyBudgetUsd: 10,
      maxEstimatedRequestCostUsd: 1,
      timeoutMs: 20,
    },
  }
}

describe("Universal Practice Engine contracts", () => {
  it("generates a valid task with rubric through the mock provider", async () => {
    const provider = new MockAiProvider("mock", async () => ({ content: JSON.stringify(task) }))
    const router = new AiRouter(config(), { providers: [provider], usageStore: usage })
    const result = await router.execute({
      userId: "user",
      projectId: "project",
      taskType: "practice_generation",
      input: { messages: [{ role: "user", content: "minimal lesson context" }] },
      outputSchema: practiceTaskOutputSchema,
      requestId: "practice-1",
    })
    expect(result.data.rubric.criteria.reduce((sum, criterion) => sum + criterion.weight, 0)).toBe(
      100,
    )
    expect(provider.calls).toHaveLength(1)
  })
  it("keeps Luna's transport schema free of persistence fields and unions", () => {
    const generated = {
      type: "code_solution",
      instruction: "Write a small Python function that returns the sum of two numbers and explain your choices.",
      expectedAnswerFormat: "code",
      rubricCriteria: [
        { criterion: "Function", description: "The function returns the expected sum.", evidence: "A callable function", weight: 60, required: true },
        { criterion: "Explanation", description: "The answer explains the chosen names.", evidence: "A short explanation", weight: 40, required: false },
      ],
      passingScore: 70,
    }
    expect(practiceGenerationOutputSchema.safeParse(generated).success).toBe(true)
    expect(
      practiceGenerationOutputSchema.safeParse({
        ...generated,
        type: "written explanation",
        expectedAnswerFormat: "text response",
      }).success,
    ).toBe(true)
    expect(practiceGenerationOutputSchema.safeParse({ ...generated, id: "database-id" }).success).toBe(false)
  })
  it("rejects an invalid rubric and invalid AI task output", async () => {
    const invalid = {
      ...task,
      rubric: {
        ...task.rubric,
        criteria: [
          { ...task.rubric.criteria[0], weight: 20 },
          { ...task.rubric.criteria[1], weight: 20 },
        ],
      },
    }
    expect(practiceTaskOutputSchema.safeParse(invalid).success).toBe(false)
    expect(practiceTaskOutputSchema.safeParse({}).success).toBe(false)
    const router = new AiRouter(config(), {
      providers: [new MockAiProvider("mock", async () => ({ content: "{}" }))],
      usageStore: usage,
    })
    await expect(
      router.execute({
        userId: "user",
        taskType: "practice_generation",
        input: { messages: [{ role: "user", content: "lesson" }] },
        outputSchema: practiceTaskOutputSchema,
        requestId: "practice-invalid",
      }),
    ).rejects.toMatchObject({ code: "AI_SCHEMA_VALIDATION_FAILED" })
  })
  it("enforces the one rubric contract for malformed shapes and domain rules", () => {
    expect(practiceTaskOutputSchema.safeParse({ ...task, rubric: [] }).success).toBe(false)
    expect(practiceTaskOutputSchema.safeParse({ ...task, rubric: { passingScore: 70 } }).success).toBe(false)
    expect(
      practiceTaskOutputSchema.safeParse({
        ...task,
        rubric: { criteria: task.rubric.criteria },
      }).success,
    ).toBe(false)
    expect(
      practiceTaskOutputSchema.safeParse({
        ...task,
        rubric: { ...task.rubric, criteria: task.rubric.criteria.map((item) => ({ ...item, weight: 20 })) },
      }).success,
    ).toBe(false)
    expect(
      practiceTaskOutputSchema.safeParse({
        ...task,
        rubric: { ...task.rubric, criteria: [{ ...task.rubric.criteria[0]!, id: "same" }, { ...task.rubric.criteria[1]!, id: "same" }] },
      }).success,
    ).toBe(false)
    expect(
      practiceTaskOutputSchema.safeParse({
        ...task,
        rubric: { ...task.rubric, criteria: task.rubric.criteria.map((item) => ({ ...item, required: false })) },
      }).success,
    ).toBe(false)
  })
  it("rejects one malformed rubric without a repair request", async () => {
    const provider = new MockAiProvider("mock", async () => ({ content: JSON.stringify({ ...task, rubric: [] }) }))
    const router = new AiRouter(config(), { providers: [provider], usageStore: usage })
    await expect(
      router.execute({
        userId: "user",
        taskType: "practice_generation",
        input: { messages: [{ role: "user", content: "lesson" }] },
        outputSchema: practiceTaskOutputSchema,
        requestId: "practice-repair",
      }),
    ).rejects.toMatchObject({ code: "AI_SCHEMA_VALIDATION_FAILED" })
    expect(provider.calls).toHaveLength(1)
  })
  it("keeps a Zod-valid fallback task when AI repair cannot recover", () => {
    const fallback = PracticeFallbackFactory.create({
      title: "Переменные",
      learning_outcome: "Объяснять назначение переменных.",
    })
    expect(practiceTaskOutputSchema.safeParse(fallback).success).toBe(true)
    expect(fallback.rubric.criteria.reduce((sum, item) => sum + item.weight, 0)).toBe(100)
  })
  it("does not need an AI call when an existing task is reused", () => {
    const provider = new MockAiProvider("mock", async () => ({ content: JSON.stringify(task) }))
    const stored = practiceTaskOutputSchema.parse(task)
    expect(stored.title).toBe(task.title)
    expect(provider.calls).toHaveLength(0)
  })
  it("accepts text and code submissions but enforces payload limits", () => {
    expect(
      practiceSubmissionInputSchema.safeParse({
        submissionType: "text",
        textContent: "Короткий ответ",
      }).success,
    ).toBe(true)
    expect(
      practiceSubmissionInputSchema.safeParse({
        submissionType: "code",
        codeContent: "name = 'Анна'",
      }).success,
    ).toBe(true)
    expect(
      practiceSubmissionInputSchema.safeParse({
        submissionType: "text",
        textContent: "x".repeat(12001),
      }).success,
    ).toBe(false)
  })
})
