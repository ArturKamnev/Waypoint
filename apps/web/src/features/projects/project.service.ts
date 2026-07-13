import type { LearningProjectInput } from "@learn2future/core"

import type { ProjectFormValues } from "./project.schema"

export function toLearningProjectInput(values: ProjectFormValues): LearningProjectInput {
  return {
    title: values.title,
    rawGoal: values.rawGoal,
    direction: values.direction,
    currentLevel: values.currentLevel,
    weeklyHours: values.weeklyHours,
  }
}
