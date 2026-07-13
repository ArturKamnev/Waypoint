import Link from "next/link"

import { Plus } from "lucide-react"

import { Button } from "@learn2future/ui/components/ui/button"
import { DotPattern } from "@learn2future/ui/components/magicui/dot-pattern"

export function EmptyProjects({ activeOnly = false }: { activeOnly?: boolean }) {
  return (
    <section className="relative overflow-hidden rounded-xl border bg-card px-6 py-12 text-center shadow-sm sm:px-12">
      <DotPattern className="opacity-30 [mask-image:radial-gradient(220px_circle_at_center,white,transparent)]" />
      <div className="relative mx-auto max-w-md space-y-4">
        <h2 className="text-xl font-semibold">
          {activeOnly ? "Активных проектов пока нет" : "Учебных проектов пока нет"}
        </h2>
        <p className="text-sm leading-6 text-muted-foreground">
          {activeOnly
            ? "Создайте проект и настройте обучение, когда будет доступен следующий этап."
            : "Начните с цели — проект сохранится как черновик без обращения к AI."}
        </p>
        {!activeOnly && (
          <Button asChild>
            <Link href="/projects/new">
              <Plus />
              Создать проект
            </Link>
          </Button>
        )}
      </div>
    </section>
  )
}
