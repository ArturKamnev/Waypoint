"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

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

import { createProjectAction, updateProjectAction } from "../actions"
import { createProjectSchema, projectFormSchema, type CreateProjectValues, type ProjectFormValues } from "../project.schema"
import { PROJECT_DIRECTIONS, PROJECT_LEVELS } from "../project.types"
import type { Locale } from "@/i18n"
import { getLearnerMessages } from "@/i18n/learner"

interface ProjectFormProps {
  initialValues?: ProjectFormValues
  projectId?: string
  onSuccess?: () => void
  locale: Locale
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
  locale,
}: ProjectFormProps) {
  if (!projectId)
    return <CreateProjectForm locale={locale} {...(onSuccess ? { onSuccess } : {})} />
  return (
    <EditProjectForm
      initialValues={initialValues}
      projectId={projectId}
      locale={locale}
      {...(onSuccess ? { onSuccess } : {})}
    />
  )
}

function EditProjectForm({
  initialValues = defaultValues,
  projectId,
  onSuccess,
  locale,
}: ProjectFormProps & { projectId: string }) {
  const copy = getLearnerMessages(locale).project
  const errors = getLearnerMessages(locale).errors
  const router = useRouter()
  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: initialValues,
  })
  function validationMessage(code: string | undefined) {
    const messages = {
      PROJECT_TITLE_TOO_SHORT: copy.titleTooShort,
      PROJECT_TITLE_TOO_LONG: copy.titleTooLong,
      PROJECT_GOAL_TOO_SHORT: copy.goalTooShort,
      PROJECT_GOAL_TOO_LONG: copy.goalTooLong,
      PROJECT_HOURS_INTEGER: copy.hoursInteger,
      PROJECT_HOURS_TOO_LOW: copy.hoursTooLow,
      PROJECT_HOURS_TOO_HIGH: copy.hoursTooHigh,
    } as const
    return code && code in messages ? messages[code as keyof typeof messages] : errors.validation
  }
  async function onSubmit(values: ProjectFormValues) {
    if (!projectId) return
    const result = await updateProjectAction(projectId, values)
    if (result.status === "error") {
      toast.error(errors[result.code === "AUTH_SESSION_EXPIRED" ? "session" : result.code === "PROJECT_VALIDATION_FAILED" ? "validation" : "saveFailed"])
      return
    }
    toast.success(errors[result.code === "PROJECT_CREATED" ? "projectCreated" : "projectUpdated"])
    onSuccess?.()
    router.refresh()
  }
  return (
    <Form {...form}>
      <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormField
          control={form.control}
          name="title"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>{copy.title}</FormLabel>
              <FormControl>
                <Input placeholder={copy.titlePlaceholder} autoFocus {...field} />
              </FormControl>
              {fieldState.error ? <FormMessage>{validationMessage(fieldState.error.message)}</FormMessage> : null}
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="rawGoal"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>{copy.goal}</FormLabel>
              <FormControl>
                <Textarea
                  className="min-h-32"
                  placeholder={copy.goalPlaceholder}
                  {...field}
                />
              </FormControl>
              <FormDescription>
                {copy.goalHint}
              </FormDescription>
              {fieldState.error ? <FormMessage>{validationMessage(fieldState.error.message)}</FormMessage> : null}
            </FormItem>
          )}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="direction"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{copy.direction}</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {PROJECT_DIRECTIONS.map((value) => (
                      <SelectItem key={value} value={value}>
                        {value === "undecided" ? copy.directionUndecided : value === "web_development" ? copy.directionWeb : value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldState.error ? <FormMessage>{validationMessage(fieldState.error.message)}</FormMessage> : null}
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="currentLevel"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{copy.level}</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {PROJECT_LEVELS.map((value) => (
                      <SelectItem key={value} value={value}>
                        {value === "beginner" ? copy.levelBeginner : value === "foundations" ? copy.levelFoundations : copy.levelSmallProjects}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldState.error ? <FormMessage>{validationMessage(fieldState.error.message)}</FormMessage> : null}
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="weeklyHours"
          render={({ field, fieldState }) => (
            <FormItem className="max-w-xs">
              <FormLabel>{copy.weeklyHours}</FormLabel>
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
              <FormDescription>{copy.weeklyHoursHint}</FormDescription>
              {fieldState.error ? <FormMessage>{validationMessage(fieldState.error.message)}</FormMessage> : null}
            </FormItem>
          )}
        />
        <Button type="submit" className="min-h-11" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting
            ? copy.saving
            : copy.saveChanges}
        </Button>
      </form>
    </Form>
  )
}

function CreateProjectForm({ locale, onSuccess }: Pick<ProjectFormProps, "locale" | "onSuccess">) {
  const copy = getLearnerMessages(locale).project
  const errors = getLearnerMessages(locale).errors
  const router = useRouter()
  const form = useForm<CreateProjectValues>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: { rawGoal: "" },
  })
  async function onSubmit(values: CreateProjectValues) {
    const result = await createProjectAction(values)
    if (result.status === "error") {
      toast.error(errors[result.code === "AUTH_SESSION_EXPIRED" ? "session" : result.code === "PROJECT_VALIDATION_FAILED" ? "validation" : "saveFailed"])
      return
    }
    toast.success(errors.projectCreated)
    onSuccess?.()
    if (result.projectId) router.push(`/projects/${result.projectId}/setup`)
  }
  const rawGoalError = form.formState.errors.rawGoal?.message
  const validationMessage = rawGoalError === "PROJECT_GOAL_TOO_SHORT"
    ? copy.goalTooShort
    : rawGoalError === "PROJECT_GOAL_TOO_LONG"
      ? copy.goalTooLong
      : errors.validation
  return (
    <Form {...form}>
      <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <FormField
          control={form.control}
          name="rawGoal"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{copy.goal}</FormLabel>
              <FormControl>
                <Textarea className="min-h-32" placeholder={copy.goalPlaceholder} autoFocus {...field} />
              </FormControl>
              <FormDescription>{copy.goalHint}</FormDescription>
              {rawGoalError ? <FormMessage>{validationMessage}</FormMessage> : null}
            </FormItem>
          )}
        />
        <Button type="submit" className="min-h-11" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? copy.saving : copy.createProject}
        </Button>
      </form>
    </Form>
  )
}
