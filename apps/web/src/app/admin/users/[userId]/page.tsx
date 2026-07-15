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

export default async function AdminUserPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params
  const data = await getAdminUser(userId)
  if (!data) notFound()
  return (
    <AdminPage
      title={data.profile?.display_name ?? data.user.email ?? "Пользователь"}
      description={`ID: ${data.user.id}`}
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Профиль и доступ</CardTitle>
            <CardDescription>
              Email: {data.user.email ?? "—"} · регистрация {formatDate(data.user.created_at)}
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
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Статус</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              Роль:{" "}
              <Badge>
                {data.role?.role === "superadmin"
                  ? "Суперадминистратор"
                  : data.role?.role === "admin"
                    ? "Администратор"
                    : "Пользователь"}
              </Badge>
            </div>
            <p>
              Аккаунт:{" "}
              {data.settings?.account_status === "active"
                ? "Активен"
                : (data.settings?.account_status ?? "Активен")}
            </p>
            <p>Последний вход: {formatDate(data.user.last_sign_in_at)}</p>
            <p className="text-xs text-muted-foreground">
              Опасные операции (роль, блокировка, удаление) требуют суперадминистратора, причину и
              повторное подтверждение через защищённые серверные действия.
            </p>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Проекты</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {data.projects.length ? (
              data.projects.map((project) => (
                <p key={project.id}>
                  {project.title} · {project.status}
                </p>
              ))
            ) : (
              <p className="text-muted-foreground">Нет проектов.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Последние обращения к наставнику и ошибки</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {data.requests.length ? (
              data.requests.map((request) => (
                <p key={request.request_id}>
                  {request.task_type} ·{" "}
                  {request.status === "success" ? "успешно" : (request.error_code ?? "ошибка")} ·{" "}
                  {formatDate(request.created_at)}
                </p>
              ))
            ) : (
              <p className="text-muted-foreground">Нет запросов.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  )
}
