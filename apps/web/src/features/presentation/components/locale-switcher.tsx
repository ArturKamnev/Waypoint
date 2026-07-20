"use client"

import { Languages } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTransition } from "react"

import { Button } from "@learn2future/ui/components/ui/button"

import { LOCALE_COOKIE, localeNames, type Locale } from "../locale"

export function LocaleSwitcher({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const nextLocale: Locale = locale === "ru" ? "en" : "ru"
  const label = locale === "ru" ? "Switch to English" : "Переключить на русский"

  function changeLocale() {
    document.cookie = `${LOCALE_COOKIE}=${nextLocale}; path=/; max-age=31536000; samesite=lax`
    startTransition(() => router.refresh())
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size={compact ? "icon" : "sm"}
      className={compact ? "size-9" : "gap-2"}
      onClick={changeLocale}
      disabled={pending}
      aria-label={label}
      title={label}
    >
      <Languages className="size-4" aria-hidden="true" />
      {!compact ? <span>{localeNames[nextLocale][locale]}</span> : null}
    </Button>
  )
}
