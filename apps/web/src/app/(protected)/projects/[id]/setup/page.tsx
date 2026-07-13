import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { getLearningProject, getProjectInterview } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"

import { requireUser } from "@/features/auth/server"
import { ProjectSetupFlow } from "@/features/interviews/components/project-setup-flow"
import { toInterviewView } from "@/features/interviews/interview.view"

export const metadata: Metadata = { title: "Настройка обучения" }

export default async function ProjectSetupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser(`/projects/${id}/setup`)
  const supabase = await createServerSupabaseClient()
  const { data: project } = await getLearningProject(supabase, user.id, id)
  if (!project) notFound()

  const { data: interview } = await getProjectInterview(supabase, user.id, project.id)

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Проект: {project.title}</p>
        <h1 className="mt-1 text-balance text-3xl font-semibold tracking-tight">
          Настройка обучения
        </h1>
      </div>
      <ProjectSetupFlow
        projectId={project.id}
        projectTitle={project.title}
        initialInterview={interview ? toInterviewView(interview) : null}
      />
    </div>
  )
}
