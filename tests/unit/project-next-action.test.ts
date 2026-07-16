import { describe, expect, it } from "vitest"

import type { Roadmap, RoadmapNode } from "@learn2future/database"

import { resolveProjectNextAction } from "../../apps/web/src/features/projects/next-action-resolver"

const completedInterview = {
  status: "completed",
  learning_profile: {
    goal: "Научиться Python backend",
    direction: "python_backend",
    currentLevel: "beginner",
    weeklyHours: 4,
    preferredFormat: "mixed",
    knownTopics: [],
    missingPrerequisites: [],
    constraints: [],
    targetOutcome: "Сделать API",
    summary: "Учебный профиль полностью готов к подготовке маршрута.",
  },
}

function roadmap(state: string, status = "review"): Roadmap {
  return {
    id: "roadmap-1", project_id: "project-1", user_id: "user-1", version: 1,
    title: "Маршрут", description: "Описание", estimated_weeks: 8, status,
    accepted_at: status === "accepted" ? "2026-07-16T00:00:00.000Z" : null,
    generation_metadata: { state }, generation_request_id: null,
    generation_started_at: null, generation_completed_at: null, failure_code: null,
    actual_model: null, attempt_count: 1, created_at: "2026-07-16T00:00:00.000Z", updated_at: "2026-07-16T00:00:00.000Z",
  }
}

function node(status: string): RoadmapNode {
  return {
    id: "node-1", roadmap_id: "roadmap-1", title: "Основы", description: "Описание",
    learning_outcome: "Результат", difficulty: "beginner", estimated_minutes: 30,
    type: "theory", order_index: 0, position_x: 0, position_y: 0, status,
    created_at: "2026-07-16T00:00:00.000Z", updated_at: "2026-07-16T00:00:00.000Z",
  }
}

describe("project next action resolver", () => {
  it("keeps a new learner in the interview", () => {
    expect(resolveProjectNextAction("project-1", null, null, []).kind).toBe("continue_interview")
  })

  it("sends a completed profile without a route to route preparation", () => {
    expect(resolveProjectNextAction("project-1", completedInterview, null, []).kind).toBe("generate_route")
  })

  it("offers a safe retry after failed generation", () => {
    expect(resolveProjectNextAction("project-1", completedInterview, roadmap("error"), []).kind).toBe("retry_failed_generation")
  })

  it("opens the first persisted available stage after acceptance", () => {
    const action = resolveProjectNextAction("project-1", completedInterview, roadmap("ready", "accepted"), [node("available")])
    expect(action).toMatchObject({ kind: "open_first_stage", url: "/projects/project-1/learn/node-1", available: true })
  })
})
