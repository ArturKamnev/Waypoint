"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"

import { Button } from "@learn2future/ui/components/ui/button"
import { cn } from "@learn2future/ui/lib/utils"

import { setCurrentLocale } from "@/i18n/actions"
import { setDocumentLocale } from "@/i18n/client"
import { type Locale, SUPPORTED_LOCALES } from "@/i18n/config"

/** The same explicit RU / EN segmented control is used on every public and learner surface. */
export function LocaleSwitcher({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function changeLocale(nextLocale: Locale) {
    if (nextLocale === locale) return
    startTransition(async () => {
      setDocumentLocale(nextLocale)
      await setCurrentLocale(nextLocale)
      router.refresh()
    })
  }

  return (
    <div
      role="group"
      aria-label="Interface language"
      className={cn("inline-flex items-center rounded-md border border-border bg-muted/40 p-0.5", compact && "p-0")}
    >
      {SUPPORTED_LOCALES.map((candidate) => (
        <Button
          key={candidate}
          type="button"
          variant={candidate === locale ? "secondary" : "ghost"}
          size="sm"
          className={cn("h-7 min-w-8 px-2 text-xs font-semibold", compact && "h-8 min-w-8 px-1.5")}
          onClick={() => changeLocale(candidate)}
          disabled={pending}
          aria-pressed={candidate === locale}
          aria-label={candidate === "ru" ? "Русский" : "English"}
        >
          {candidate.toUpperCase()}
        </Button>
      ))}
    </div>
  )
}
