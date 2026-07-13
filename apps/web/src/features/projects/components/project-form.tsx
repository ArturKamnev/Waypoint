"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@learn2future/ui/components/ui/button"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@learn2future/ui/components/ui/form"
import { Input } from "@learn2future/ui/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@learn2future/ui/components/ui/select"
import { Textarea } from "@learn2future/ui/components/ui/textarea"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { createProjectAction, updateProjectAction } from "../actions"
import { projectFormSchema, type ProjectFormValues } from "../project.schema"
import { PROJECT_DIRECTION_LABELS, PROJECT_LEVEL_LABELS } from "../project.types"

interface ProjectFormProps {
  initialValues?: ProjectFormValues
  projectId?: string
  onSuccess?: () => void
}

const defaultValues: ProjectFormValues = {
  title: "",
  rawGoal: "",
  direction: "undecided",
  currentLevel: "beginner",
  weeklyHours: 3,
}

export function ProjectForm({
  initialValues = defaultValues,
  projectId,
  onSuccess,
}: ProjectFormProps) {
  const router = useRouter()
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: initialValues,
  })

  async function onSubmit(values: ProjectFormValues) {
    const result = projectId
      ? await updateProjectAction(projectId, values)
      : await createProjectAction(values)

    if (result.status === "error") {
      toast.error(result.message)
      return
    }

    toast.success(result.message)
    onSuccess?.()
    if (result.projectId && !projectId) router.push(`/projects/${result.projectId}`)
    else router.refresh()
  }

  return (
    <Form {...form}>
      <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Название</FormLabel>
              <FormControl>
                <Input placeholder="Например, Python для backend-разработки" autoFocus {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="rawGoal"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Учебная цель</FormLabel>
              <FormControl>
                <Textarea placeholder="Опишите, чему хотите научиться и для чего." {...field} />
              </FormControl>
              <FormDescription>От 10 до 1000 символов. AI пока не вызывается.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="direction"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Направление</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {Object.entries(PROJECT_DIRECTION_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="currentLevel"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Текущий уровень</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {Object.entries(PROJECT_LEVEL_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="weeklyHours"
          render={({ field }) => (
            <FormItem className="max-w-xs">
              <FormLabel>Часов в неделю</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1}
                  max={80}
                  inputMode="numeric"
                  {...field}
                  onChange={(event) => field.onChange(Number(event.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting
            ? "Сохраняем…"
            : projectId
              ? "Сохранить изменения"
              : "Создать проект"}
        </Button>
      </form>
    </Form>
  )
}
