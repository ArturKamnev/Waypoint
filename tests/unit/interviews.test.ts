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
  goalValidationOutputSchema,
  learningProfileOutputSchema,
  validateInterviewAnswers,
} from "../../apps/web/src/features/interviews/interview.schemas"

const validQuestions = [
  {
    id: "experience",
    text: "Какой опыт программирования у вас уже есть?",
    type: "single_choice" as const,
    required: true,
    options: ["Начинаю с нуля", "Знаю основы", "Делал небольшие проекты"],
  },
  {
    id: "hours",
    text: "Сколько часов в неделю вы готовы уделять обучению?",
    type: "number" as const,
    required: true,
    options: null,
  },
  {
    id: "format",
    text: "Какой формат обучения вам удобнее всего?",
    type: "multiple_choice" as const,
    required: false,
    options: ["Текст", "Видео", "Практика"],
  },
]

const validGoalResult = {
  isValid: true,
  normalizedGoal: "Освоить Python и FastAPI для создания backend-сервисов за шесть месяцев.",
  detectedDirection: "python_backend" as const,
  clarification: null,
  warnings: [],
  questions: validQuestions,
}

const usageStore: AiUsageStore = {
  hasRequest: async () => false,
  getUserDailyUsage: async () => ({ requestCount: 0, estimatedCostUsd: 0 }),
  getGlobalDailyUsage: async () => ({ requestCount: 0, estimatedCostUsd: 0 }),
  record: async () => undefined,
}

function routerConfig(): AiRouterConfig {
  const rule = { primary: { provider: "mock", model: "mock-model" } }
  return {
    routingRules: Object.fromEntries(
      AI_TASK_TYPES.map((taskType) => [taskType, rule]),
    ) as AiRouterConfig["routingRules"],
    pricing: { pricingVersion: "test", models: {} },
    limits: {
      enabled: true,
      maxUserRequestsPerDay: 10,
      maxOutputTokens: 500,
      maxGlobalDailyBudgetUsd: 10,
      maxEstimatedRequestCostUsd: 1,
      timeoutMs: 100,
    },
  }
}

describe("project interview contracts", () => {
  it("accepts a concrete goal and three generated questions", () => {
    expect(goalValidationOutputSchema.safeParse(validGoalResult).success).toBe(true)
  })

  it("accepts broad and unrealistic goals only without questions", () => {
    const broad = {
      ...validGoalResult,
      isValid: false,
      normalizedGoal: "Выбрать одно направление и сформулировать достижимый результат обучения.",
      clarification: "Цель слишком широкая: лучше выбрать один практический результат.",
      questions: [],
    }
    const unrealistic = {
      ...broad,
      clarification:
        "Цель нереалистична для заявленного срока: уменьшите объём или увеличьте срок.",
    }

    expect(goalValidationOutputSchema.safeParse(broad).success).toBe(true)
    expect(goalValidationOutputSchema.safeParse(unrealistic).success).toBe(true)
    expect(
      goalValidationOutputSchema.safeParse({ ...broad, questions: validQuestions }).success,
    ).toBe(false)
  })

  it("preserves a normalized Russian goal when the original text contains mistakes", () => {
    const result = {
      ...validGoalResult,
      normalizedGoal: "Научиться создавать backend-сервисы на Python.",
    }
    expect(goalValidationOutputSchema.parse(result).normalizedGoal).toContain("backend-сервисы")
  })

  it("allows partial answer saves but requires all required answers before completion", () => {
    expect(
      validateInterviewAnswers(
        validQuestions,
        { experience: "Начинаю с нуля" },
        { requireAll: false },
      ).success,
    ).toBe(true)
    expect(validateInterviewAnswers(validQuestions, { experience: "Начинаю с нуля" }).success).toBe(
      false,
    )
    expect(
      validateInterviewAnswers(validQuestions, { unknown: "answer" }, { requireAll: false })
        .success,
    ).toBe(false)
  })

  it("accepts a structured learning profile", () => {
    expect(
      learningProfileOutputSchema.safeParse({
        goal: validGoalResult.normalizedGoal,
        direction: "python_backend",
        currentLevel: "beginner",
        targetOutcome: "Создать и развернуть небольшой API-сервис.",
        weeklyHours: 6,
        preferredFormat: "mixed",
        knownTopics: [],
        missingPrerequisites: ["Основы Python"],
        constraints: ["Не более шести часов в неделю"],
        summary: "Начинающий разработчик с реалистичной целью и стабильным учебным ритмом.",
      }).success,
    ).toBe(true)
  })

  it("uses exactly two mocked AI calls for validation and profile creation", async () => {
    const responses = [
      validGoalResult,
      {
        goal: validGoalResult.normalizedGoal,
        direction: "python_backend",
        currentLevel: "beginner",
        targetOutcome: "Создать API-сервис.",
        weeklyHours: 6,
        preferredFormat: "mixed",
        knownTopics: [],
        missingPrerequisites: ["Основы Python"],
        constraints: [],
        summary: "Профиль готов к созданию roadmap.",
      },
    ]
    const provider = new MockAiProvider("mock", async () => {
      const response = responses.shift()
      if (!response) throw new Error("Missing mock response")
      return { content: JSON.stringify(response), usage: { inputTokens: 10, outputTokens: 10 } }
    })
    const router = new AiRouter(routerConfig(), { providers: [provider], usageStore })

    await router.execute({
      userId: "user-1",
      projectId: "project-1",
      taskType: "goal_validation",
      input: { messages: [{ role: "user", content: "safe server prompt" }] },
      outputSchema: goalValidationOutputSchema,
      requestId: "interview-goal-1",
    })
    await router.execute({
      userId: "user-1",
      projectId: "project-1",
      taskType: "interview_summary",
      input: { messages: [{ role: "user", content: "safe server prompt" }] },
      outputSchema: learningProfileOutputSchema,
      requestId: "interview-summary-1",
    })

    expect(provider.calls).toHaveLength(2)
  })

  it("rejects invalid AI output and handles an unavailable mock provider", async () => {
    const invalidRouter = new AiRouter(routerConfig(), {
      providers: [new MockAiProvider("mock", async () => ({ content: "{}" }))],
      usageStore,
    })
    const unavailableRouter = new AiRouter(routerConfig(), {
      providers: [
        new MockAiProvider("mock", async () => {
          throw new AiRouterError("AI_PROVIDER_UNAVAILABLE")
        }),
      ],
      usageStore,
    })
    const request = {
      userId: "user-1",
      taskType: "goal_validation" as const,
      input: { messages: [{ role: "user" as const, content: "safe server prompt" }] },
      outputSchema: goalValidationOutputSchema,
    }

    await expect(
      invalidRouter.execute({ ...request, requestId: "invalid-interview-output" }),
    ).rejects.toMatchObject({
      code: "AI_SCHEMA_VALIDATION_FAILED",
    })
    await expect(
      unavailableRouter.execute({ ...request, requestId: "unavailable-interview-provider" }),
    ).rejects.toMatchObject({
      code: "AI_PROVIDER_UNAVAILABLE",
    })
  })
})
