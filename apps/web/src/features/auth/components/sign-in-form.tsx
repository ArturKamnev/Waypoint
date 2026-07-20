"use client"

import { useEffect, useState, useTransition } from "react"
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
} from "@learn2future/ui/components/ui/form"
import { Input } from "@learn2future/ui/components/ui/input"

import { signInAction } from "../actions"
import { getAuthResultMessage } from "../copy"
import { signInSchema, type SignInValues } from "../schemas"
import { FormFeedback } from "./form-feedback"
import { LocalizedFormMessage } from "./localized-form-message"
import { PasswordInput } from "./password-input"
import { SubmitButton } from "./submit-button"
import { useAuthExperience } from "./auth-experience-shell"

export function SignInForm({
  nextPath,
  initialEmail,
  onEmailChange,
}: {
  nextPath?: string | undefined
  initialEmail: string
  onEmailChange: (email: string) => void
}) {
  const { copy } = useAuthExperience()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: initialEmail, password: "" },
  })
  useEffect(() => {
    form.setFocus("email")
  }, [form])
  function onSubmit(values: SignInValues) {
    setError(null)
    startTransition(async () => {
      const result = await signInAction(values, nextPath)
      if (result.status === "error") {
        setError(getAuthResultMessage(copy, result.code))
        return
      }
      toast.success(getAuthResultMessage(copy, result.code))
      router.replace(result.redirectTo ?? "/dashboard")
      router.refresh()
    })
  }
  return (
    <Form {...form}>
      <form
        aria-label={copy.signIn}
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
      >
        {error ? <FormFeedback status="error" message={error} /> : null}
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
                  autoFocus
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
                  autoComplete="current-password"
                  showLabel={copy.showPassword}
                  hideLabel={copy.hidePassword}
                  {...field}
                />
              </FormControl>
              <LocalizedFormMessage />
            </FormItem>
          )}
        />
        <SubmitButton pending={pending} pendingText={copy.signingIn}>
          {copy.signIn}
        </SubmitButton>
      </form>
    </Form>
  )
}
