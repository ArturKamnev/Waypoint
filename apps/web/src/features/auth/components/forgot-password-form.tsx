"use client"

import { useEffect, useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@learn2future/ui/components/ui/form"
import { Input } from "@learn2future/ui/components/ui/input"

import { forgotPasswordAction } from "../actions"
import { getAuthResultMessage } from "../copy"
import { forgotPasswordSchema, type ForgotPasswordValues } from "../schemas"
import { FormFeedback } from "./form-feedback"
import { LocalizedFormMessage } from "./localized-form-message"
import { SubmitButton } from "./submit-button"
import { useAuthExperience } from "./auth-experience-shell"

export function ForgotPasswordForm({
  initialEmail,
  onEmailChange,
  onSent,
}: {
  initialEmail: string
  onEmailChange: (email: string) => void
  onSent: () => void
}) {
  const { copy } = useAuthExperience()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: initialEmail },
  })
  useEffect(() => {
    form.setFocus("email")
  }, [form])
  function onSubmit(values: ForgotPasswordValues) {
    setError(null)
    startTransition(async () => {
      const result = await forgotPasswordAction(values)
      if (result.status === "error") {
        setError(getAuthResultMessage(copy, result.code))
        return
      }
      onSent()
    })
  }
  return (
    <Form {...form}>
      <form
        aria-label={copy.recoverAccess}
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
        <SubmitButton pending={pending} pendingText={copy.sendingEmail}>
          {copy.sendLink}
        </SubmitButton>
      </form>
    </Form>
  )
}
