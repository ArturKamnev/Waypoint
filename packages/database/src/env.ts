import { z } from "zod"

const publicEnvironmentSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
})

const serverEnvironmentSchema = publicEnvironmentSchema.extend({
  APP_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  ALPHA_MODE: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  ALPHA_ALLOWED_EMAILS: z
    .string()
    .default("")
    .transform((value) =>
      value
        .split(",")
        .map((email) => email.trim().toLocaleLowerCase())
        .filter(Boolean),
    ),
})

export type PublicEnvironment = z.infer<typeof publicEnvironmentSchema>
export type ServerEnvironment = z.infer<typeof serverEnvironmentSchema>

export function parsePublicEnvironment(input: unknown): PublicEnvironment {
  return publicEnvironmentSchema.parse(input)
}

export function safeParsePublicEnvironment(input: unknown) {
  return publicEnvironmentSchema.safeParse(input)
}

export function parseServerEnvironment(input: unknown): ServerEnvironment {
  return serverEnvironmentSchema.parse(input)
}

export function safeParseServerEnvironment(input: unknown) {
  return serverEnvironmentSchema.safeParse(input)
}

export function isAlphaEmailAllowed(
  environment: ServerEnvironment,
  email: string | null | undefined,
) {
  return (
    !environment.ALPHA_MODE ||
    Boolean(email && environment.ALPHA_ALLOWED_EMAILS.includes(email.toLocaleLowerCase()))
  )
}
