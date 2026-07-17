"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@learn2future/ui/components/ui/form"
import { Input } from "@learn2future/ui/components/ui/input"
import { forgotPasswordAction } from "../actions"
import { forgotPasswordSchema, type ForgotPasswordValues } from "../schemas"
import { FormFeedback } from "./form-feedback"
import { SubmitButton } from "./submit-button"
import { setAuthVisualState } from "./cosmic-scene/auth-visual-state"

export function ForgotPasswordForm() {
  const [pending, startTransition] = useTransition()
  const [feedback, setFeedback] = useState<{ status: "error" | "success"; message: string } | null>(
    null,
  )
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  })
  function onSubmit(values: ForgotPasswordValues) {
    setFeedback(null)
    setAuthVisualState("submitting")
    startTransition(async () => {
      const result = await forgotPasswordAction(values)
      setFeedback({ status: result.status, message: result.message })
      setAuthVisualState(result.status === "success" ? "success" : "error")
    })
  }
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} onFocusCapture={() => setAuthVisualState("formFocused")} onBlurCapture={() => setAuthVisualState("idle")} className="space-y-5" noValidate>
        {feedback ? <FormFeedback {...feedback} /> : null}
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Эл. почта</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <SubmitButton pending={pending} pendingText="Отправляем письмо">Отправить ссылку</SubmitButton>
      </form>
    </Form>
  )
}
