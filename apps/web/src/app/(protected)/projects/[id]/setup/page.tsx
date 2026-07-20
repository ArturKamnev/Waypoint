import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { getLearningProject, getProjectInterview } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"

import { requireUser } from "@/features/auth/server"
import { ProjectSetupFlow } from "@/features/interviews/components/project-setup-flow"
import { toInterviewView } from "@/features/interviews/interview.view"
import { getCurrentLocale } from "@/i18n/server"
import { getLearnerMessages } from "@/i18n/learner"

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCurrentLocale()
  return { title: locale === "en" ? "Clarify your goal" : "Уточнение цели" }
}

export default async function ProjectSetupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser(`/projects/${id}/setup`)
  const supabase = await createServerSupabaseClient()
  const { data: project } = await getLearningProject(supabase, user.id, id)
  if (!project) notFound()
  const locale = await getCurrentLocale()
  const copy = getLearnerMessages(locale).setup
  const { data: interview } = await getProjectInterview(supabase, user.id, project.id)
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-primary">{copy.pageDirection}: {project.title}</p>
        <h1 className="text-balance text-3xl font-semibold tracking-tight">
          {copy.pageTitle}
        </h1>
        <p className="max-w-2xl text-pretty leading-6 text-muted-foreground">
          {copy.pageDescription}
        </p>
      </header>
      <ProjectSetupFlow
        projectId={project.id}
        projectTitle={project.title}
        initialInterview={interview ? toInterviewView(interview) : null}
        locale={locale}
      />
    </div>
  )
}
