"use client"

import { useTheme } from "next-themes"

import { Toaster } from "@learn2future/ui/components/ui/sonner"

import { useHydrated } from "@/components/use-hydrated"

export function ThemedToaster() {
  const { resolvedTheme } = useTheme()
  const mounted = useHydrated()

  return (
    <Toaster
      position="top-center"
      closeButton
      richColors
      theme={mounted && resolvedTheme === "dark" ? "dark" : "light"}
    />
  )
}
