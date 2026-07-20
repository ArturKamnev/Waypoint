import Link from "next/link"
import { ArrowRight, Plus } from "lucide-react"

import { Button } from "@learn2future/ui/components/ui/button"

import { WaypointMark } from "@/features/navigation/components/waypoint-mark"
import type { Locale } from "@/features/presentation/locale"
import { getMessages } from "@/features/presentation/messages"

export function EmptyProjects({ activeOnly = false, locale }: { activeOnly?: boolean; locale: Locale }) {
  const copy = getMessages(locale).projects
  return (
    <section className="max-w-xl py-4 sm:py-6">
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium text-primary"><WaypointMark /><span>{copy.nextStep}</span></div>
        <h2 className="text-balance text-xl font-semibold tracking-tight sm:text-2xl">{activeOnly ? copy.noActive : copy.noProjects}</h2>
        <p className="max-w-lg text-pretty text-sm leading-6 text-muted-foreground">{activeOnly ? copy.noActiveDescription : copy.noProjectsDescription}</p>
        <Button asChild className="min-h-10"><Link href="/projects/new"><Plus aria-hidden="true" /> {copy.create}</Link></Button>
        {activeOnly ? <Button asChild variant="link" className="-ml-4"><Link href="/projects">{copy.viewAll} <ArrowRight aria-hidden="true" /></Link></Button> : null}
      </div>
    </section>
  )
}
