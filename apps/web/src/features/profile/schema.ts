import { z } from "zod"

import type { Locale } from "@/features/presentation/locale"

export function getLanguageOptions(locale: Locale) {
  return locale === "en"
    ? [
        { value: "ru", label: "Russian" },
        { value: "en", label: "English" },
      ]
    : [
        { value: "ru", label: "Русский" },
        { value: "en", label: "Английский" },
      ]
}

export const timezoneOptions = [
  "Asia/Almaty",
  "Asia/Tashkent",
  "Asia/Tbilisi",
  "Europe/Moscow",
  "Europe/Kyiv",
  "Europe/Berlin",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "UTC",
] as const

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Введите имя.")
    .max(80, "Имя должно содержать не более 80 символов."),
  language: z.enum(["ru", "en"], { message: "Выберите язык." }),
  timezone: z.enum(timezoneOptions, { message: "Выберите часовой пояс." }),
})

export type ProfileValues = z.infer<typeof profileSchema>
