import type { Metadata } from "next"
import { notFound } from "next/navigation"

import {
  getAcceptedRoadmapForProject,
  getLearningProject,
  getRoadmapNode,
} from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"

import { requireUser } from "@/features/auth/server"
import { LessonWorkspace } from "@/features/lessons/components/lesson-workspace"
import { getCurrentLocale } from "@/i18n/server"
import { getLearnerMessages } from "@/i18n/learner"

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCurrentLocale()
  return { title: getLearnerMessages(locale).metadata.lessonTitle }
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string; nodeId: string }>
}) {
  const { id, nodeId } = await params
  const user = await requireUser(`/projects/${id}/learn/${nodeId}`)
  const supabase = await createServerSupabaseClient()
  const { data: project } = await getLearningProject(supabase, user.id, id)
  if (!project) notFound()
  const { data: roadmap } = await getAcceptedRoadmapForProject(supabase, user.id, project.id)
  if (!roadmap) notFound()
  const { data: node } = await getRoadmapNode(supabase, roadmap.id, nodeId)
  if (!node) notFound()
  const locale = await getCurrentLocale()
  return <LessonWorkspace projectId={project.id} nodeId={node.id} nodeTitle={node.title} locale={locale} />
}
