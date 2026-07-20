import { Card, CardContent, CardHeader, CardTitle } from "@learn2future/ui/components/ui/card"

import { AdminPage } from "@/features/admin/components/page"
import { getMessages } from "@/features/presentation/messages"
import { getCurrentLocale } from "@/i18n/server"

export default async function AdminContentPage() {
  const { admin: copy } = getMessages(await getCurrentLocale())
  return (
    <AdminPage
      title={copy.content}
      description={copy.contentDescription}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>{copy.roadmaps}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {copy.roadmapsDescription}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{copy.lessonsAndTasks}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {copy.lessonsAndTasksDescription}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{copy.evaluations}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {copy.evaluationsDescription}
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  )
}
