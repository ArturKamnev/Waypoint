import { describe, expect, it } from "vitest"

import { reconcileEvaluations } from "@learn2future/core"

import {
  normalizeAssessment,
  shouldRunSecondary,
} from "../../apps/web/src/features/evaluations/evaluation.service"
import {
  EvaluationToolRegistry,
  ObjectiveAnswerTool,
} from "../../apps/web/src/features/evaluations/evaluation.tools"

const task = {
  evaluationStrategy: "ai_only" as const,
  passingScore: 70,
  rubric: {
    passingScore: 70,
    criteria: [
      {
        id: "required",
        name: "Required",
        description: "Required criterion",
        weight: 60,
        required: true,
        evidenceExpected: ["evidence"],
      },
      {
        id: "quality",
        name: "Quality",
        description: "Quality criterion",
        weight: 40,
        required: false,
        evidenceExpected: ["evidence"],
      },
    ],
  },
}
function assessment(overrides: Partial<ReturnType<typeof normalizeAssessment>> = {}) {
  return {
    status: "passed" as const,
    score: 80,
    confidence: 0.9,
    criteriaResults: [
      {
        criterionId: "required",
        score: 50,
        maxScore: 60,
        passed: true,
        evidence: "Specific answer evidence",
        feedback: "Good",
      },
      {
        criterionId: "quality",
        score: 30,
        maxScore: 40,
        passed: true,
        evidence: "Specific quality evidence",
        feedback: "Good",
      },
    ],
    strengths: ["Clear explanation"],
    mistakes: [],
    missingConcepts: [],
    feedback: "Good work",
    nextAction: "Continue",
    requiresSecondaryReview: false,
    ...overrides,
  }
}

describe("Adaptive Evaluation Engine", () => {
  it("accepts an AI-only result that meets rubric requirements", () => {
    expect(normalizeAssessment(task, assessment()).status).toBe("passed")
  })
  it("checks multiple-choice answers objectively", async () => {
    const result = await new ObjectiveAnswerTool().evaluate({
      submission: { structuredAnswers: { answer: "B" }, textContent: null },
      config: {
        mode: "multiple_choice",
        expectedAnswers: { answer: "b" },
        allowPartialMatch: false,
      },
    })
    expect(result.evidence).toMatchObject({ correct: 1, total: 1, passed: true })
  })
  it("checks classifications by key", async () => {
    const result = await new ObjectiveAnswerTool().evaluate({
      submission: {
        structuredAnswers: { python: "language", postgres: "database" },
        textContent: null,
      },
      config: {
        mode: "classification",
        expectedAnswers: { python: "language", postgres: "database" },
        allowPartialMatch: false,
      },
    })
    expect(result.evidence).toMatchObject({ score: 100, passed: true })
  })
  it("reports partial objective matches without treating them as full pass", async () => {
    const result = await new ObjectiveAnswerTool().evaluate({
      submission: { structuredAnswers: { a: "yes", b: "no" }, textContent: null },
      config: {
        mode: "structured",
        expectedAnswers: { a: "yes", b: "yes" },
        allowPartialMatch: false,
      },
    })
    expect(result.evidence).toMatchObject({ score: 50, passed: false })
  })
  it("does not allow a missing required criterion to pass", () => {
    expect(
      normalizeAssessment(
        task,
        assessment({ criteriaResults: [assessment().criteriaResults[1]!], score: 90 }),
      ).status,
    ).toBe("needs_revision")
  })
  it("does not allow a score below passing score to pass", () => {
    expect(
      normalizeAssessment(
        task,
        assessment({
          score: 60,
          criteriaResults: [
            { ...assessment().criteriaResults[0]!, score: 40 },
            { ...assessment().criteriaResults[1]!, score: 20 },
          ],
        }),
      ).status,
    ).toBe("needs_revision")
  })
  it("skips secondary review for a confident, unambiguous result", () => {
    expect(
      shouldRunSecondary({ task, primary: assessment(), tools: [], userRequested: false }),
    ).toBe(false)
  })
  it("requests secondary review for low confidence", () => {
    expect(
      shouldRunSecondary({
        task,
        primary: assessment({ confidence: 0.5 }),
        tools: [],
        userRequested: false,
      }),
    ).toBe(true)
  })
  it("never passes a serious evaluator conflict", () => {
    const result = reconcileEvaluations(
      assessment(),
      assessment({
        status: "retry",
        score: 40,
        confidence: 0.9,
        criteriaResults: [{ ...assessment().criteriaResults[0]!, passed: false, score: 0 }],
      }),
    )
    expect(result.status).toBe("needs_revision")
  })
  it("returns a typed unavailable result for future tools", async () => {
    const code = new EvaluationToolRegistry().get("code")
    expect(
      await code?.evaluate({
        submission: { structuredAnswers: null, textContent: null },
        config: null,
      }),
    ).toMatchObject({ status: "tool_unavailable", errorCode: "tool_unavailable" })
  })
})
