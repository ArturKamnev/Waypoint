import type { Metadata } from "next"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"

import { requireUser } from "@/features/auth/server"
import { ProjectForm } from "@/features/projects/components/project-form"

export const metadata: Metadata = { title: "Создать проект" }

export default async function NewProjectPage() {
  await requireUser("/projects/new")

  return (
    <Card className="max-w-2xl shadow-sm">
      <CardHeader>
        <CardTitle>
          <h1 className="text-2xl">Создать проект</h1>
        </CardTitle>
        <CardDescription>
          Сохраните цель и исходные параметры. Настройка с AI-наставником будет доступна на
          сразу после создания.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ProjectForm />
      </CardContent>
    </Card>
  )
}
