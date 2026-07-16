import Link from "next/link"
import { ArrowRight, Plus } from "lucide-react"

import { Button } from "@learn2future/ui/components/ui/button"
import { WaypointMark } from "@/features/navigation/components/waypoint-mark"

export function EmptyProjects({ activeOnly = false }: { activeOnly?: boolean }) {
  return (
    <section className="max-w-xl py-4 sm:py-6">
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium text-primary">
          <WaypointMark />
          <span>Следующий шаг</span>
        </div>
        <h2 className="text-balance text-xl font-semibold tracking-tight sm:text-2xl">
          {activeOnly ? "Пока нет активного направления" : "Пока нет направлений обучения"}
        </h2>
        <p className="max-w-lg text-pretty text-sm leading-6 text-muted-foreground">
          {activeOnly
            ? "Создайте первую учебную цель — после короткой настройки появится ваш маршрут."
            : "Начните с того, чему хотите научиться. Цель сохранится, а затем наставник поможет уточнить её."}
        </p>
        <Button asChild className="min-h-10">
          <Link href="/projects/new">
            <Plus aria-hidden="true" /> Создать направление
          </Link>
        </Button>
        {activeOnly ? (
          <Button asChild variant="link" className="-ml-4">
            <Link href="/projects">
              Посмотреть все направления <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        ) : null}
      </div>
    </section>
  )
}
