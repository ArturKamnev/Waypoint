import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"

import { AuthShell } from "@/features/auth/components/auth-shell"

export default function AlphaClosedPage() {
  return (
    <AuthShell>
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Закрытое тестирование</CardTitle>
          <CardDescription>
            Этот аккаунт пока не добавлен в список участников раннего доступа.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm leading-6 text-muted-foreground">
          Обратитесь к команде Waypoint, чтобы получить доступ.
        </CardContent>
      </Card>
    </AuthShell>
  )
}
