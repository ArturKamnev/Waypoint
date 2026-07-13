import { z } from "zod"

const emailSchema = z
  .string()
  .trim()
  .min(1, "Введите email.")
  .max(254, "Email слишком длинный.")
  .email("Введите корректный email.")

export const passwordSchema = z
  .string()
  .min(8, "Пароль должен содержать не менее 8 символов.")
  .max(72, "Пароль должен содержать не более 72 символов.")
  .regex(/[A-Za-zА-Яа-яЁё]/, "Добавьте в пароль хотя бы одну букву.")
  .regex(/[0-9]/, "Добавьте в пароль хотя бы одну цифру.")

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Введите пароль."),
})

export const signUpSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, "Введите имя.")
      .max(80, "Имя должно содержать не более 80 символов."),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Повторите пароль."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Пароли не совпадают.",
  })

export const forgotPasswordSchema = z.object({
  email: emailSchema,
})

export const updatePasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Повторите пароль."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Пароли не совпадают.",
  })

export type SignInValues = z.infer<typeof signInSchema>
export type SignUpValues = z.infer<typeof signUpSchema>
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>
export type UpdatePasswordValues = z.infer<typeof updatePasswordSchema>
