"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { toast } from "sonner"

import { signOutAction } from "@/features/auth/actions"
import type { Locale } from "@/features/presentation/locale"
import { getMessages } from "@/features/presentation/messages"

export function useSignOut(locale: Locale) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const copy = getMessages(locale).auth

  function signOut() {
    if (pending) return

    startTransition(async () => {
      const result = await signOutAction()
      if (result.status === "error") {
        toast.error(copy.operationFailed)
        return
      }

      toast.success(copy.signedOut)
      router.replace(result.redirectTo ?? "/auth?mode=login")
      router.refresh()
    })
  }

  return { pending, signOut }
}
