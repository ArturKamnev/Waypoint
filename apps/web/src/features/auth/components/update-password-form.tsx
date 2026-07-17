"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@learn2future/ui/components/ui/form"
import { updatePasswordAction } from "../actions"
import { updatePasswordSchema, type UpdatePasswordValues } from "../schemas"
import { FormFeedback } from "./form-feedback"
import { PasswordInput } from "./password-input"
import { SubmitButton } from "./submit-button"
import { setAuthVisualState } from "./cosmic-scene/auth-visual-state"

export function UpdatePasswordForm() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<UpdatePasswordValues>({
    resolver: zodResolver(updatePasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  })
  function onSubmit(values: UpdatePasswordValues) {
    setError(null)
    setAuthVisualState("submitting")
    startTransition(async () => {
      const result = await updatePasswordAction(values)
      if (result.status === "error") {
        setError(result.message)
        setAuthVisualState("error")
        return
      }
      setAuthVisualState("success")
      toast.success(result.message)
      router.replace(result.redirectTo ?? "/dashboard")
      router.refresh()
    })
  }
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} onFocusCapture={() => setAuthVisualState("formFocused")} onBlurCapture={() => setAuthVisualState("idle")} className="space-y-5" noValidate>
        {error ? <FormFeedback status="error" message={error} /> : null}
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Новый пароль</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" {...field} />
              </FormControl>
              <FormDescription>Не менее 8 символов, включая букву и цифру.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Повторите новый пароль</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <SubmitButton pending={pending} pendingText="Сохраняем пароль">Сохранить пароль</SubmitButton>
      </form>
    </Form>
  )
}
