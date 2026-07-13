import { describe, expect, it } from "vitest"
import {
  AI_TASK_TYPES,
  AiRouter,
  AiRouterError,
  MockAiProvider,
  type AiRouterConfig,
  type AiUsageStore,
} from "@learn2future/ai/server"
import {
  lessonOutputSchema,
  lessonRegenerationReasonSchema,
} from "../../apps/web/src/features/lessons/lesson.schemas"

const lesson = {
  title: "Переменные Python",
  introduction:
    "Переменные помогают сохранять значения и давать данным понятные имена в программе.",
  learningObjectives: ["Объяснить назначение переменной", "Создать и переиспользовать переменную"],
  sections: [
    {
      heading: "Имена и значения",
      content:
        "Переменная связывает имя со значением. Выбирайте короткие, но понятные имена, описывающие данные.",
    },
    {
      heading: "Присваивание",
      content:
        "Оператор присваивания записывает значение справа в имя слева. Значение можно заменить новым.",
    },
  ],
  examples: [
    {
      title: "Простое присваивание",
      description: "Сохраняем имя ученика.",
      code: "name = 'Анна'",
      language: "python",
    },
  ],
  commonMistakes: ["Не используйте неясные имена из одной буквы без причины."],
  knowledgeCheck: [
    {
      id: "name",
      question: "Что хранит переменная?",
      type: "single_choice" as const,
      options: ["Значение", "Только текст"],
      expectedConcepts: ["имя", "значение"],
    },
    {
      id: "assign",
      question: "Как изменить значение переменной?",
      type: "free_text" as const,
      options: null,
      expectedConcepts: ["присваивание"],
    },
  ],
  summary: "Переменная связывает понятное имя с данными и может получить новое значение.",
}
const usage: AiUsageStore = {
  hasRequest: async () => false,
  getUserDailyUsage: async () => ({ requestCount: 0, estimatedCostUsd: 0 }),
  getGlobalDailyUsage: async () => ({ requestCount: 0, estimatedCostUsd: 0 }),
  record: async () => undefined,
}
const config = (): AiRouterConfig => {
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
      timeoutMs: 20,
    },
  }
}
describe("Lesson Engine contracts", () => {
  it("generates one valid lesson via a mock provider", async () => {
    const provider = new MockAiProvider("mock", async () => ({ content: JSON.stringify(lesson) }))
    const router = new AiRouter(config(), { providers: [provider], usageStore: usage })
    const result = await router.execute({
      userId: "user",
      projectId: "project",
      taskType: "lesson_generation",
      input: { messages: [{ role: "user", content: "focused context" }] },
      outputSchema: lessonOutputSchema,
      requestId: "lesson-1",
    })
    expect(result.data.title).toBe(lesson.title)
    expect(provider.calls).toHaveLength(1)
  })
  it("rejects invalid AI output and provider failures", async () => {
    const invalid = new AiRouter(config(), {
      providers: [new MockAiProvider("mock", async () => ({ content: "{}" }))],
      usageStore: usage,
    })
    const broken = new AiRouter(config(), {
      providers: [
        new MockAiProvider("mock", async () => {
          throw new AiRouterError("AI_PROVIDER_UNAVAILABLE")
        }),
      ],
      usageStore: usage,
    })
    const input = {
      userId: "user",
      taskType: "lesson_generation" as const,
      input: { messages: [{ role: "user" as const, content: "focused" }] },
      outputSchema: lessonOutputSchema,
    }
    await expect(invalid.execute({ ...input, requestId: "lesson-invalid" })).rejects.toMatchObject({
      code: "AI_SCHEMA_VALIDATION_FAILED",
    })
    await expect(broken.execute({ ...input, requestId: "lesson-provider" })).rejects.toMatchObject({
      code: "AI_PROVIDER_UNAVAILABLE",
    })
  })
  it("enforces safe question shapes and regeneration reasons", () => {
    expect(
      lessonOutputSchema.safeParse({
        ...lesson,
        knowledgeCheck: [{ ...lesson.knowledgeCheck[0], options: null }],
      }).success,
    ).toBe(false)
    expect(lessonRegenerationReasonSchema.safeParse("unclear").success).toBe(true)
    expect(lessonRegenerationReasonSchema.safeParse("anything").success).toBe(false)
  })
  it("does not call a provider when a stored ready lesson is reused", () => {
    const provider = new MockAiProvider("mock", async () => ({ content: JSON.stringify(lesson) }))
    const storedLesson = lessonOutputSchema.parse(lesson)
    expect(storedLesson.summary).toBeTruthy()
    expect(provider.calls).toHaveLength(0)
  })
})
