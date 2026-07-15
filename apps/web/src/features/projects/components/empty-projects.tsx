import Link from "next/link"
import { ArrowRight, Plus } from "lucide-react"

import { Button } from "@learn2future/ui/components/ui/button"

export function EmptyProjects({ activeOnly = false }: { activeOnly?: boolean }) {
  return (
    <section className="border-y border-border/70 px-6 py-14 text-center sm:px-12">
      <div className="mx-auto max-w-md space-y-4">
        <p className="text-sm font-medium text-primary">Следующий шаг</p>
        <h2 className="text-balance text-2xl font-semibold">
          {activeOnly ? "Пока нет активного направления" : "Пока нет направлений обучения"}
        </h2>
        <p className="text-pretty text-sm leading-6 text-muted-foreground">
          {activeOnly
            ? "Создайте первую учебную цель — после короткой настройки появится ваш маршрут."
            : "Начните с того, чему хотите научиться. Цель сохранится, а затем наставник поможет уточнить её."}
        </p>
        <Button asChild>
          <Link href="/projects/new">
            <Plus aria-hidden="true" /> Создать направление
          </Link>
        </Button>
        {activeOnly ? (
          <Button asChild variant="link">
            <Link href="/projects">
              Посмотреть все направления <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        ) : null}
      </div>
    </section>
  )
}
