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
} from "@learn2future/ui/components/ui/form"
import { Input } from "@learn2future/ui/components/ui/input"

import { signUpAction } from "../actions"
import { getAuthResultMessage } from "../copy"
import { signUpSchema, type SignUpValues } from "../schemas"
import { FormFeedback } from "./form-feedback"
import { LocalizedFormMessage } from "./localized-form-message"
import { PasswordInput } from "./password-input"
import { SubmitButton } from "./submit-button"
import { useAuthExperience } from "./auth-experience-shell"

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
  const { copy } = useAuthExperience()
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
        setError(getAuthResultMessage(copy, result.code))
        return
      }
      toast.success(getAuthResultMessage(copy, result.code))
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
        aria-label={copy.createAccount}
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
              <FormLabel>{copy.name}</FormLabel>
              <FormControl>
                <Input
                  autoComplete="name"
                  autoFocus
                  placeholder={copy.namePlaceholder}
                  {...field}
                  onChange={(event) => {
                    field.onChange(event)
                    onDisplayNameChange(event.target.value)
                  }}
                />
              </FormControl>
              <LocalizedFormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{copy.email}</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder={copy.emailPlaceholder}
                  {...field}
                  onChange={(event) => {
                    field.onChange(event)
                    onEmailChange(event.target.value)
                  }}
                />
              </FormControl>
              <LocalizedFormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{copy.password}</FormLabel>
              <FormControl>
                <PasswordInput
                  autoComplete="new-password"
                  showLabel={copy.showPassword}
                  hideLabel={copy.hidePassword}
                  {...field}
                />
              </FormControl>
              <FormDescription>{copy.passwordHint}</FormDescription>
              <LocalizedFormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{copy.confirmPassword}</FormLabel>
              <FormControl>
                <PasswordInput
                  autoComplete="new-password"
                  showLabel={copy.showPassword}
                  hideLabel={copy.hidePassword}
                  {...field}
                />
              </FormControl>
              <LocalizedFormMessage />
            </FormItem>
          )}
        />
        <SubmitButton pending={pending} pendingText={copy.creatingAccount}>
          {copy.createAccount}
        </SubmitButton>
      </form>
    </Form>
  )
}
