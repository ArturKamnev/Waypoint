import { describe, expect, it } from "vitest"

import { getSafeRedirectPath } from "../../apps/web/src/features/auth/result"
import { getAuthMode } from "../../apps/web/src/features/auth/auth-mode"
import {
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
} from "../../apps/web/src/features/auth/schemas"
import { profileSchema } from "../../apps/web/src/features/profile/schema"

describe("auth contracts", () => {
  it("accepts a strong registration payload", () => {
    expect(
      signUpSchema.safeParse({
        displayName: "Анна",
        email: "anna@example.com",
        password: "Secure123",
        confirmPassword: "Secure123",
      }).success,
    ).toBe(true)
  })

  it("rejects weak, mismatched, and incomplete credentials", () => {
    expect(signInSchema.safeParse({ email: "invalid", password: "" }).success).toBe(false)
    expect(
      signUpSchema.safeParse({
        displayName: "Анна",
        email: "anna@example.com",
        password: "password",
        confirmPassword: "different",
      }).success,
    ).toBe(false)
    expect(
      updatePasswordSchema.safeParse({ password: "short", confirmPassword: "short" }).success,
    ).toBe(false)
  })

  it("allows only known same-origin redirect targets", () => {
    expect(getSafeRedirectPath("/settings/profile")).toBe("/settings/profile")
    expect(getSafeRedirectPath("/projects/new")).toBe("/projects/new")
    expect(getSafeRedirectPath("/projects/11111111-1111-4111-8111-111111111111")).toBe(
      "/projects/11111111-1111-4111-8111-111111111111",
    )
    expect(getSafeRedirectPath("https://example.com")).toBe("/dashboard")
    expect(getSafeRedirectPath("//example.com")).toBe("/dashboard")
  })

  it("resolves only supported auth experience modes", () => {
    expect(getAuthMode("login")).toBe("login")
    expect(getAuthMode("register")).toBe("register")
    expect(getAuthMode("recovery")).toBe("recovery")
    expect(getAuthMode("unknown")).toBe("login")
  })

  it("limits editable profile values", () => {
    expect(
      profileSchema.safeParse({
        displayName: "Анна",
        language: "ru",
        timezone: "Asia/Almaty",
        role: "admin",
      }).data,
    ).toEqual({ displayName: "Анна", language: "ru", timezone: "Asia/Almaty" })
  })
})
