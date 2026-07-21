import { PROJECT_DIRECTIONS, PROJECT_LEVELS, PROJECT_STATUSES } from "@learn2future/core"
import { z } from "zod"

export const projectFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "PROJECT_TITLE_TOO_SHORT")
    .max(120, "PROJECT_TITLE_TOO_LONG"),
  rawGoal: z
    .string()
    .trim()
    .min(10, "PROJECT_GOAL_TOO_SHORT")
    .max(1000, "PROJECT_GOAL_TOO_LONG"),
  direction: z.enum(PROJECT_DIRECTIONS),
  currentLevel: z.enum(PROJECT_LEVELS),
  weeklyHours: z
    .number()
    .int("PROJECT_HOURS_INTEGER")
    .min(1, "PROJECT_HOURS_TOO_LOW")
    .max(80, "PROJECT_HOURS_TOO_HIGH"),
})

export const createProjectSchema = z.object({
  rawGoal: z
    .string()
    .trim()
    .min(10, "PROJECT_GOAL_TOO_SHORT")
    .max(1000, "PROJECT_GOAL_TOO_LONG"),
})

export const projectIdSchema = z.uuid("PROJECT_ID_INVALID")
export const projectStatusSchema = z.enum(PROJECT_STATUSES)

export type ProjectFormValues = z.infer<typeof projectFormSchema>
export type CreateProjectValues = z.infer<typeof createProjectSchema>
