import { describe, expect, it } from "vitest"

import {
  getArchiveStatus,
  getPauseStatus,
  getRestoredStatus,
  ProjectStateError,
} from "@learn2future/core"

import { projectFormSchema } from "../../apps/web/src/features/projects/project.schema"

const validProject = {
  title: "Python для backend-разработки",
  rawGoal: "Хочу освоить Python для создания надёжных backend-сервисов.",
  direction: "python_backend",
  currentLevel: "foundations",
  weeklyHours: 6,
}

describe("project contracts", () => {
  it("accepts a valid project and rejects an invalid goal or schedule", () => {
    expect(projectFormSchema.safeParse(validProject).success).toBe(true)
    expect(projectFormSchema.safeParse({ ...validProject, rawGoal: "Коротко" }).success).toBe(false)
    expect(projectFormSchema.safeParse({ ...validProject, weeklyHours: 0 }).success).toBe(false)
  })

  it("allows only valid project state changes", () => {
    expect(getPauseStatus("draft")).toBe("paused")
    expect(getArchiveStatus("paused")).toBe("archived")
    expect(getRestoredStatus("archived")).toBe("draft")
    expect(() => getPauseStatus("completed")).toThrow(ProjectStateError)
    expect(() => getRestoredStatus("active")).toThrow(ProjectStateError)
  })
})
