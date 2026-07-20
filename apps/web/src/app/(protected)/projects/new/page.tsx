import type { Metadata } from "next"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { requireUser } from "@/features/auth/server"
import { ProjectForm } from "@/features/projects/components/project-form"
import { getCurrentLocale } from "@/i18n/server"
import { getLearnerMessages } from "@/i18n/learner"

export const metadata: Metadata = { title: "Create direction" }

export default async function NewProjectPage() {
  await requireUser("/projects/new")
  const locale = await getCurrentLocale()
  const copy = getLearnerMessages(locale).project
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" className="-ml-3">
        <Link href="/projects">
          <ArrowLeft aria-hidden="true" /> {copy.back}
        </Link>
      </Button>
      <section className="max-w-2xl">
        <div className="space-y-3">
          <p className="text-sm font-medium text-primary">{copy.newGoal}</p>
          <div>
            <h1 className="text-balance text-3xl tracking-tight">
              {copy.createTitle}
            </h1>
          </div>
          <p className="max-w-2xl text-pretty leading-6 text-muted-foreground">
            {copy.createDescription}
          </p>
        </div>
        <div className="mt-8">
          <ProjectForm locale={locale} />
        </div>
      </section>
    </div>
  )
}
