import type { Metadata } from "next"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { requireUser } from "@/features/auth/server"
import { ProjectForm } from "@/features/projects/components/project-form"

export const metadata: Metadata = { title: "Создать направление" }

export default async function NewProjectPage() {
  await requireUser("/projects/new")
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" className="-ml-3">
        <Link href="/projects">
          <ArrowLeft aria-hidden="true" /> К направлениям
        </Link>
      </Button>
      <section className="max-w-2xl">
        <div className="space-y-3">
          <p className="text-sm font-medium text-primary">Новая цель</p>
          <div>
            <h1 className="text-balance text-3xl tracking-tight">
              Расскажите, чему хотите научиться
            </h1>
          </div>
          <p className="max-w-2xl text-pretty leading-6 text-muted-foreground">
            Сохраните цель и исходные условия. Затем наставник задаст несколько вопросов, чтобы
            подготовить ваш учебный маршрут.
          </p>
        </div>
        <div className="mt-8">
          <ProjectForm />
        </div>
      </section>
    </div>
  )
}
