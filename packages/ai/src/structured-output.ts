import { z } from "zod"

/** Converts the existing strict Zod contract into the provider JSON Schema payload. */
export function createStrictJsonSchema(schema: z.ZodType): Record<string, unknown> {
  return z.toJSONSchema(schema, { unrepresentable: "any" })
}
