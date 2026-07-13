import { PROJECT_DIRECTIONS, PROJECT_LEVELS, PROJECT_STATUSES } from "@learn2future/core"
import { z } from "zod"

export const projectFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Введите название не короче 2 символов.")
    .max(120, "Название не должно быть длиннее 120 символов."),
  rawGoal: z
    .string()
    .trim()
    .min(10, "Опишите цель минимум в 10 символах.")
    .max(1000, "Цель не должна быть длиннее 1000 символов."),
  direction: z.enum(PROJECT_DIRECTIONS),
  currentLevel: z.enum(PROJECT_LEVELS),
  weeklyHours: z
    .number()
    .int("Укажите целое число.")
    .min(1, "Минимум 1 час в неделю.")
    .max(80, "Максимум 80 часов в неделю."),
})

export const projectIdSchema = z.uuid("Некорректный идентификатор проекта.")
export const projectStatusSchema = z.enum(PROJECT_STATUSES)

export type ProjectFormValues = z.infer<typeof projectFormSchema>
