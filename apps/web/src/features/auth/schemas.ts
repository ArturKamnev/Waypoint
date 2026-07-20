import { z } from "zod"

const emailSchema = z
  .string()
  .trim()
  .min(1, "AUTH_EMAIL_REQUIRED")
  .max(254, "AUTH_EMAIL_TOO_LONG")
  .email("AUTH_EMAIL_INVALID")

export const passwordSchema = z
  .string()
  .min(8, "AUTH_PASSWORD_TOO_SHORT")
  .max(72, "AUTH_PASSWORD_TOO_LONG")
  .regex(/[A-Za-zА-Яа-яЁё]/, "AUTH_PASSWORD_LETTER_REQUIRED")
  .regex(/[0-9]/, "AUTH_PASSWORD_NUMBER_REQUIRED")

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "AUTH_PASSWORD_REQUIRED"),
})

export const signUpSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, "AUTH_NAME_REQUIRED")
      .max(80, "AUTH_NAME_TOO_LONG"),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "AUTH_CONFIRMATION_REQUIRED"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "AUTH_PASSWORDS_MISMATCH",
  })

export const forgotPasswordSchema = z.object({
  email: emailSchema,
})

export const updatePasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "AUTH_CONFIRMATION_REQUIRED"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "AUTH_PASSWORDS_MISMATCH",
  })

export type SignInValues = z.infer<typeof signInSchema>
export type SignUpValues = z.infer<typeof signUpSchema>
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>
export type UpdatePasswordValues = z.infer<typeof updatePasswordSchema>
