import { z } from "zod"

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
    .min(1, "PROFILE_NAME_REQUIRED")
    .max(80, "PROFILE_NAME_TOO_LONG"),
  language: z.enum(["ru", "en"], { message: "PROFILE_LANGUAGE_REQUIRED" }),
  timezone: z.enum(timezoneOptions, { message: "PROFILE_TIMEZONE_REQUIRED" }),
})

export type ProfileValues = z.infer<typeof profileSchema>
