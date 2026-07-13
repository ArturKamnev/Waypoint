import { describe, expect, it } from "vitest"
import { z } from "zod"

import { parseAiOutput } from "@learn2future/ai"
import { MVP_BILLING_CAPABILITY } from "@learn2future/billing"
import { PRODUCT_STAGE, SUPPORTED_LEARNING_TRACKS } from "@learn2future/core"
import { safeParsePublicEnvironment, safeParseServerEnvironment } from "@learn2future/database"

describe("foundation contracts", () => {
  it("keeps the MVP scope explicit", () => {
    expect(PRODUCT_STAGE).toBe("mvp-development")
    expect(SUPPORTED_LEARNING_TRACKS).toEqual(["python", "python-backend"])
    expect(MVP_BILLING_CAPABILITY).toEqual({ enabled: false, reason: "outside-mvp-scope" })
  })

  it("requires AI output to pass a Zod contract", () => {
    const schema = z.object({ title: z.string().min(1) })
    expect(parseAiOutput(schema, { title: "Python" })).toEqual({ title: "Python" })
    expect(() => parseAiOutput(schema, { title: "" })).toThrow()
  })

  it("rejects incomplete public Supabase configuration", () => {
    expect(safeParsePublicEnvironment({}).success).toBe(false)
    expect(
      safeParsePublicEnvironment({
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      }).success,
    ).toBe(true)

    expect(
      safeParseServerEnvironment({
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      }).success,
    ).toBe(false)
    expect(
      safeParseServerEnvironment({
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
        APP_URL: "https://learn2future.example",
      }).success,
    ).toBe(true)
  })
})
