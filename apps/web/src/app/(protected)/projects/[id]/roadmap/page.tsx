import type { Metadata } from "next"
import { notFound } from "next/navigation"

import {
  getLatestRoadmapForProject,
  getLearningProject,
  getProjectInterview,
  listRoadmapEdges,
  listRoadmapNodes,
} from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"

import { requireUser } from "@/features/auth/server"
import { learningProfileOutputSchema } from "@/features/interviews/interview.schemas"
import { RoadmapWorkspace } from "@/features/roadmaps/components/roadmap-workspace"
import { toRoadmapView } from "@/features/roadmaps/roadmap.types"
import { getCurrentLocale } from "@/i18n/server"
import { getLearnerMessages } from "@/i18n/learner"

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCurrentLocale()
  return { title: getLearnerMessages(locale).metadata.roadmapTitle }
}

export default async function ProjectRoadmapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser(`/projects/${id}/roadmap`)
  const supabase = await createServerSupabaseClient()
  const { data: project } = await getLearningProject(supabase, user.id, id)
  if (!project) notFound()
  const locale = await getCurrentLocale()

  const [{ data: interview }, { data: roadmap }] = await Promise.all([
    getProjectInterview(supabase, user.id, project.id),
    getLatestRoadmapForProject(supabase, user.id, project.id),
  ])
  const profileReady =
    interview?.status === "completed" &&
    learningProfileOutputSchema.safeParse(interview.learning_profile).success
  const [nodesResult, edgesResult] = roadmap
    ? await Promise.all([
        listRoadmapNodes(supabase, roadmap.id),
        listRoadmapEdges(supabase, roadmap.id),
      ])
    : [{ data: [] }, { data: [] }]

  return (
    <RoadmapWorkspace
      projectId={project.id}
      projectTitle={project.title}
      profileReady={profileReady}
      locale={locale}
      initialRoadmap={
        roadmap ? toRoadmapView(roadmap, nodesResult.data ?? [], edgesResult.data ?? []) : null
      }
    />
  )
}
