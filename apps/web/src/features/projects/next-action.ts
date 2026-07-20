import "server-only"

import { getLatestRoadmapForProject, getLearningProject, getProjectInterview, listRoadmapNodes } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"
import { getCurrentLocale } from "@/i18n/server"

export { resolveProjectNextAction, type ProjectNextAction, type ProjectNextActionKind } from "./next-action-resolver"
import { resolveProjectNextAction, type ProjectNextAction } from "./next-action-resolver"

/** Resolves the one learner-facing next step from persisted project state. */
export async function getProjectNextAction(projectId: string, userId: string): Promise<ProjectNextAction | null> {
  const supabase = await createServerSupabaseClient()
  const { data: project } = await getLearningProject(supabase, userId, projectId)
  if (!project) return null
  const [{ data: interview }, { data: roadmap }] = await Promise.all([getProjectInterview(supabase, userId, project.id), getLatestRoadmapForProject(supabase, userId, project.id)])
  const { data: nodes } = roadmap ? await listRoadmapNodes(supabase, roadmap.id) : { data: [] }
  return resolveProjectNextAction(project.id, interview, roadmap, nodes ?? [], await getCurrentLocale())
}
