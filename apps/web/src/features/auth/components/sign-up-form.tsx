"use client"

import { useEffect, useState, useTransition } from "react"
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
import { Input } from "@learn2future/ui/components/ui/input"

import { signUpAction } from "../actions"
import { signUpSchema, type SignUpValues } from "../schemas"
import { FormFeedback } from "./form-feedback"
import { PasswordInput } from "./password-input"
import { SubmitButton } from "./submit-button"

export function SignUpForm({
  initialEmail,
  initialDisplayName,
  onEmailChange,
  onDisplayNameChange,
  onConfirmation,
}: {
  initialEmail: string
  initialDisplayName: string
  onEmailChange: (email: string) => void
  onDisplayNameChange: (name: string) => void
  onConfirmation: () => void
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      displayName: initialDisplayName,
      email: initialEmail,
      password: "",
      confirmPassword: "",
    },
  })

  useEffect(() => {
    form.setFocus("displayName")
  }, [form])

  function onSubmit(values: SignUpValues) {
    setError(null)
    startTransition(async () => {
      const result = await signUpAction(values)
      if (result.status === "error") {
        setError(result.message)
        return
      }
      toast.success(result.message)
      if (result.redirectTo?.startsWith("/auth/confirm")) {
        onConfirmation()
        return
      }
      router.replace(result.redirectTo ?? "/dashboard")
      router.refresh()
    })
  }

  return (
    <Form {...form}>
      <form
        aria-label="Регистрация аккаунта"
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
      >
        {error ? <FormFeedback status="error" message={error} /> : null}
        <FormField
          control={form.control}
          name="displayName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Как к вам обращаться</FormLabel>
              <FormControl>
                <Input
                  autoComplete="name"
                  autoFocus
                  placeholder="Ваше имя"
                  {...field}
                  onChange={(event) => {
                    field.onChange(event)
                    onDisplayNameChange(event.target.value)
                  }}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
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
                  onChange={(event) => {
                    field.onChange(event)
                    onEmailChange(event.target.value)
                  }}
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
              <FormLabel>Повторите пароль</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <SubmitButton pending={pending} pendingText="Создаём аккаунт">
          Создать аккаунт
        </SubmitButton>
      </form>
    </Form>
  )
}
