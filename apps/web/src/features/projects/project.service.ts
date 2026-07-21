import type { LearningProjectInput } from "@learn2future/core"

import type { CreateProjectValues, ProjectFormValues } from "./project.schema"

export function toLearningProjectInput(values: ProjectFormValues): LearningProjectInput {
  return {
    title: values.title,
    rawGoal: values.rawGoal,
    direction: values.direction,
    currentLevel: values.currentLevel,
    weeklyHours: values.weeklyHours,
  }
}

export function toInitialLearningProjectInput(values: CreateProjectValues): LearningProjectInput {
  const rawGoal = values.rawGoal.trim()
  return {
    title: rawGoal.replace(/\s+/gu, " ").slice(0, 120),
    rawGoal,
    direction: null,
    currentLevel: null,
    weeklyHours: null,
  }
}
