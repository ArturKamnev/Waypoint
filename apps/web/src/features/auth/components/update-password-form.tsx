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
} from "@learn2future/ui/components/ui/form"

import { updatePasswordAction } from "../actions"
import { getAuthResultMessage } from "../copy"
import { updatePasswordSchema, type UpdatePasswordValues } from "../schemas"
import { FormFeedback } from "./form-feedback"
import { LocalizedFormMessage } from "./localized-form-message"
import { PasswordInput } from "./password-input"
import { SubmitButton } from "./submit-button"
import { useAuthExperience } from "./auth-experience-shell"

export function UpdatePasswordForm() {
  const { copy } = useAuthExperience()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<UpdatePasswordValues>({
    resolver: zodResolver(updatePasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  })
  function onSubmit(values: UpdatePasswordValues) {
    setError(null)
    startTransition(async () => {
      const result = await updatePasswordAction(values)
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
        aria-label={copy.newPassword}
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
      >
        {error ? <FormFeedback status="error" message={error} /> : null}
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{copy.newPassword}</FormLabel>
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
        <SubmitButton pending={pending} pendingText={copy.savingPassword}>
          {copy.newPassword}
        </SubmitButton>
      </form>
    </Form>
  )
}
