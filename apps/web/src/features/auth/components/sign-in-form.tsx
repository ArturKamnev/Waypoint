"use client"

import { useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@learn2future/ui/components/ui/form"
import { Input } from "@learn2future/ui/components/ui/input"

import { signInAction } from "../actions"
import { signInSchema, type SignInValues } from "../schemas"
import { FormFeedback } from "./form-feedback"
import { PasswordInput } from "./password-input"
import { SubmitButton } from "./submit-button"
import { setAuthVisualState } from "./cosmic-scene/auth-visual-state"

export function SignInForm({ nextPath }: { nextPath?: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  })
  function onSubmit(values: SignInValues) {
    setError(null)
    setAuthVisualState("submitting")
    startTransition(async () => {
      const result = await signInAction(values, nextPath)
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
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Пароль</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="current-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <SubmitButton pending={pending} pendingText="Входим в аккаунт">Войти</SubmitButton>
      </form>
    </Form>
  )
}
