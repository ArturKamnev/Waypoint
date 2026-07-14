import { Card, CardContent, CardHeader, CardTitle } from "@learn2future/ui/components/ui/card"
import { notFound } from "next/navigation"

import { AdminPage } from "@/features/admin/components/page"
import { getAdminProject } from "@/features/admin/repository"

export default async function AdminProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>
}) {
  const { projectId } = await params
  const data = await getAdminProject(projectId)
  if (!data) notFound()
  return (
    <AdminPage
      title={data.project.title}
      description={`Владелец: ${data.project.user_id} · статус: ${data.project.status}`}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Цель и профиль обучения</CardTitle>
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
            <CardTitle>Маршруты и узлы</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>Версии маршрута: {data.roadmaps.length}</p>
            {data.nodes.map((node) => (
              <p key={node.id}>
                {node.order_index}. {node.title} · {node.status}
              </p>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Уроки и задания</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>Уроков: {data.lessons.length}</p>
            <p>Заданий: {data.tasks.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Отправки и проверки</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>Отправок: {data.submissions.length}</p>
            <p>Проверок: {data.evaluations.length}</p>
          </CardContent>
        </Card>
      </div>
      <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
        Редактирование графа, оценок и повторные генерации допускаются только доверенными серверными
        операциями с Zod-проверкой, связями, транзакцией и причиной. Произвольный SQL из панели не
        предусмотрен.
      </p>
    </AdminPage>
  )
}
