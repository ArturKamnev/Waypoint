import { Card, CardContent, CardHeader, CardTitle } from "@learn2future/ui/components/ui/card"
import { notFound } from "next/navigation"

import { AdminPage } from "@/features/admin/components/page"
import { getAdminProject } from "@/features/admin/repository"
import { getMessages } from "@/features/presentation/messages"
import { getCurrentLocale } from "@/i18n/server"

function formatAdminProjectStatus(
  copy: ReturnType<typeof getMessages>["admin"]["projectDetails"],
  status: string,
) {
  const labels: Record<string, string> = {
    draft: copy.statusDraft,
    active: copy.statusActive,
    paused: copy.statusPaused,
    archived: copy.statusArchived,
    locked: copy.statusLocked,
    available: copy.statusAvailable,
    completed: copy.statusCompleted,
  }
  return labels[status] ?? copy.statusUnknown
}

export default async function AdminProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>
}) {
  const [{ projectId }, locale] = await Promise.all([params, getCurrentLocale()])
  const data = await getAdminProject(projectId)
  if (!data) notFound()
  const details = getMessages(locale).admin.projectDetails
  return (
    <AdminPage
      title={data.project.title}
      description={details.description
        .replace("{owner}", data.project.user_id)
        .replace("{status}", formatAdminProjectStatus(details, data.project.status))}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{details.goalAndProfile}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>{data.project.raw_goal}</p>
            <pre className="max-h-64 overflow-auto rounded bg-muted p-3 text-xs">
              {JSON.stringify(data.interview?.learning_profile ?? {}, null, 2)}
            </pre>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{details.roadmapsAndNodes}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>{details.roadmapVersions.replace("{count}", String(data.roadmaps.length))}</p>
            {data.nodes.map((node) => (
              <p key={node.id}>
                {node.order_index}. {node.title} · {formatAdminProjectStatus(details, node.status)}
              </p>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{details.lessonsAndTasks}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>{details.lessonsCount.replace("{count}", String(data.lessons.length))}</p>
            <p>{details.tasksCount.replace("{count}", String(data.tasks.length))}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{details.submissionsAndEvaluations}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>{details.submissionsCount.replace("{count}", String(data.submissions.length))}</p>
            <p>{details.evaluationsCount.replace("{count}", String(data.evaluations.length))}</p>
          </CardContent>
        </Card>
      </div>
      <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
        {details.safetyNotice}
      </p>
    </AdminPage>
  )
}
