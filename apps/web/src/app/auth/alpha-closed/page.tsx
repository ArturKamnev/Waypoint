import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"

export default function AlphaClosedPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg items-center px-6">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Закрытое alpha-тестирование</CardTitle>
          <CardDescription>
            Этот аккаунт пока не добавлен в список участников alpha.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Обратитесь к команде Learn2Future, чтобы получить доступ.
        </CardContent>
      </Card>
    </main>
  )
}
