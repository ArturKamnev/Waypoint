"use client"

import { Button } from "@learn2future/ui/components/ui/button"
import { Input } from "@learn2future/ui/components/ui/input"
import { Label } from "@learn2future/ui/components/ui/label"
import { Switch } from "@learn2future/ui/components/ui/switch"
import { toast } from "sonner"
import { useState, useTransition } from "react"

import { updateAdminUserProfile, updateAdminUserSettings } from "../actions"
import { getMessages } from "@/features/presentation/messages"
import type { Locale } from "@/i18n/config"

export function UserControls({
  userId,
  displayName,
  language,
  timezone,
  alphaAccess,
  plan,
  dailyAiLimit,
  locale: documentLocale,
}: {
  userId: string
  displayName: string | null
  language: string
  timezone: string | null
  alphaAccess: boolean
  plan: string
  dailyAiLimit: number | null
  locale: Locale
}) {
  const { admin: copy, common } = getMessages(documentLocale)
  const [pending, startTransition] = useTransition()
  const [name, setName] = useState(displayName ?? "")
  const [locale, setLocale] = useState(language)
  const [zone, setZone] = useState(timezone ?? "UTC")
  const [alpha, setAlpha] = useState(alphaAccess)
  const [selectedPlan, setSelectedPlan] = useState(plan)
  const [limit, setLimit] = useState(dailyAiLimit?.toString() ?? "")
  const save = () =>
    startTransition(async () => {
      try {
        await updateAdminUserProfile({
          userId,
          displayName: name || null,
          language: locale as "ru" | "en",
          timezone: zone || null,
        })
        await updateAdminUserSettings({
          userId,
          alphaAccess: alpha,
          plan: selectedPlan as "free" | "alpha" | "pro",
          dailyAiLimit: limit ? Number(limit) : null,
        })
        toast.success(copy.saved)
      } catch {
        toast.error(copy.saveFailed)
      }
    })
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <Label htmlFor="admin-name">{copy.displayName}</Label>
        <Input id="admin-name" value={name} onChange={(event) => setName(event.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="admin-zone">{copy.timezone}</Label>
        <Input id="admin-zone" value={zone} onChange={(event) => setZone(event.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="admin-language">{copy.language}</Label>
        <select
          id="admin-language"
          value={locale}
          onChange={(event) => setLocale(event.target.value)}
          className="h-9 w-full rounded-md border bg-background px-3 text-sm"
        >
          <option value="ru">{common.russian}</option>
          <option value="en">{common.english}</option>
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="admin-plan">{copy.plan}</Label>
        <select
          id="admin-plan"
          value={selectedPlan}
          onChange={(event) => setSelectedPlan(event.target.value)}
          className="h-9 w-full rounded-md border bg-background px-3 text-sm"
        >
          <option value="free">{copy.free}</option>
          <option value="alpha">{copy.alpha}</option>
          <option value="pro">{copy.pro}</option>
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="admin-limit">{copy.dailyAiLimit}</Label>
        <Input
          id="admin-limit"
          inputMode="numeric"
          value={limit}
          onChange={(event) => setLimit(event.target.value)}
          placeholder={copy.limitFromConfig}
        />
      </div>
      <label className="flex items-center gap-3 self-end rounded-md border p-2 text-sm">
        <Switch checked={alpha} onCheckedChange={setAlpha} />
        {copy.alphaAccess}
      </label>
      <Button onClick={save} disabled={pending} className="sm:col-span-2">
        {pending ? copy.saving : copy.saveSafeFields}
      </Button>
    </div>
  )
}
