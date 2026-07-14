import { Card, CardContent, CardHeader, CardTitle } from "@learn2future/ui/components/ui/card"

import { AdminPage } from "@/features/admin/components/page"

export default function AdminContentPage() {
  return (
    <AdminPage
      title="Контент"
      description="Рабочая точка для управляемых изменений учебных сущностей."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Маршруты</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Просматривайте и меняйте только валидные узлы и связи в контексте проекта.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Уроки и задания</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Архивация и повторная генерация записываются в аудит.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Оценки</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Ручная корректировка относится к опасной зоне и требует суперадминистратора.
          </CardContent>
        </Card>
      </div>
    </AdminPage>
  )
}
