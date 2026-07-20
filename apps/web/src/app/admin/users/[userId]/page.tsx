import { Badge } from "@learn2future/ui/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"
import { notFound } from "next/navigation"

import { UserControls } from "@/features/admin/components/user-controls"
import { AdminPage, formatDate } from "@/features/admin/components/page"
import { getAdminUser } from "@/features/admin/repository"
import { getMessages } from "@/features/presentation/messages"
import { getCurrentLocale } from "@/i18n/server"

function formatProjectStatus(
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

function formatAdminTask(
  copy: ReturnType<typeof getMessages>["admin"]["aiControl"],
  task: string,
) {
  const labels: Record<string, string> = {
    goal_validation: copy.taskGoalValidation,
    interview_generation: copy.taskInterviewGeneration,
    interview_summary: copy.taskInterviewSummary,
    roadmap_generation: copy.taskRoadmapGeneration,
    roadmap_review: copy.taskRoadmapReview,
    lesson_generation: copy.taskLessonGeneration,
    practice_generation: copy.taskPracticeGeneration,
    answer_evaluation: copy.taskAnswerEvaluation,
    evaluation_review: copy.taskEvaluationReview,
    hint_generation: copy.taskHintGeneration,
  }
  return labels[task] ?? task
}

export default async function AdminUserPage({ params }: { params: Promise<{ userId: string }> }) {
  const [{ userId }, locale] = await Promise.all([params, getCurrentLocale()])
  const data = await getAdminUser(userId)
  if (!data) notFound()
  const { admin: copy } = getMessages(locale)
  const details = copy.userDetails
  const projectDetails = copy.projectDetails
  return (
    <AdminPage
      title={data.profile?.display_name ?? data.user.email ?? details.fallbackName}
      description={`${details.idLabel}: ${data.user.id}`}
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{details.profileAndAccess}</CardTitle>
            <CardDescription>
              {details.emailLabel}: {data.user.email ?? "—"} · {details.registration} {formatDate(data.user.created_at, locale)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <UserControls
              userId={data.user.id}
              displayName={data.profile?.display_name ?? null}
              language={data.profile?.language ?? "ru"}
              timezone={data.profile?.timezone ?? null}
              alphaAccess={data.settings?.alpha_access ?? false}
              plan={data.settings?.plan ?? "free"}
              dailyAiLimit={data.settings?.daily_ai_limit ?? null}
              locale={locale}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{details.statusTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              {details.roleLabel}:{" "}
              <Badge>
                {data.role?.role === "superadmin"
                  ? copy.superadmin
                  : data.role?.role === "admin"
                    ? copy.administrator
                    : copy.user}
              </Badge>
            </div>
            <p>
              {details.accountLabel}:{" "}
              {data.settings?.account_status === "active"
                ? copy.active
                : data.settings?.account_status === "suspended"
                  ? copy.suspended
                  : data.settings?.account_status === "archived"
                    ? copy.archived
                    : copy.active}
            </p>
            <p>{details.lastSignInLabel}: {formatDate(data.user.last_sign_in_at, locale)}</p>
            <p className="text-xs text-muted-foreground">
              {details.dangerousOperations}
            </p>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{details.projectsTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {data.projects.length ? (
              data.projects.map((project) => (
                <p key={project.id}>
                  {project.title} · {formatProjectStatus(projectDetails, project.status)}
                </p>
              ))
            ) : (
              <p className="text-muted-foreground">{details.noProjects}</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{details.recentRequestsTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {data.requests.length ? (
              data.requests.map((request) => (
                <p key={request.request_id}>
                  {formatAdminTask(copy.aiControl, request.task_type)} ·{" "}
                  {request.status === "success" ? copy.success : (request.error_code ?? copy.error)} ·{" "}
                  {formatDate(request.created_at, locale)}
                </p>
              ))
            ) : (
              <p className="text-muted-foreground">{details.noRequests}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  )
}
