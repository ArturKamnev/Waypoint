import { Card, CardContent, CardHeader } from "@learn2future/ui/components/ui/card"
import { Skeleton } from "@learn2future/ui/components/ui/skeleton"

export default function Loading() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4" aria-label="Загрузка">
      <Card className="w-full max-w-2xl">
        <CardHeader className="gap-4 p-6 sm:p-10">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-4/5" />
        </CardHeader>
        <CardContent className="space-y-3 px-6 pb-6 sm:px-10 sm:pb-10">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-2/3" />
        </CardContent>
      </Card>
    </main>
  )
}
