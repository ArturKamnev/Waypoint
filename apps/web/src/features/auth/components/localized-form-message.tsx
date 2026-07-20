"use client"

import { useFormField } from "@learn2future/ui/components/ui/form"

import { getAuthValidationMessage } from "../copy"
import { useAuthExperience } from "./auth-experience-shell"

/** Turns stable validation codes into the active interface language. */
export function LocalizedFormMessage() {
  const { error, formMessageId } = useFormField()
  const { copy } = useAuthExperience()
  const message = getAuthValidationMessage(copy, error?.message)

  if (!error) return null

  return (
    <p id={formMessageId} className="text-xs font-medium text-destructive">
      {message ?? error.message}
    </p>
  )
}
