"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@learn2future/ui/components/ui/alert"
import { Button } from "@learn2future/ui/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"
import { Checkbox } from "@learn2future/ui/components/ui/checkbox"
import { Form } from "@learn2future/ui/components/ui/form"
import { Input } from "@learn2future/ui/components/ui/input"
import { Progress } from "@learn2future/ui/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@learn2future/ui/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@learn2future/ui/components/ui/select"
import { Textarea } from "@learn2future/ui/components/ui/textarea"

import { MentorGenerationState } from "@/components/mentor-generation-state"
import {
  completeProjectInterviewAction,
  saveProjectInterviewAnswersAction,
  startProjectInterviewAction,
} from "../actions"
import { generateRoadmapAction } from "@/features/roadmaps/actions"
import type { InterviewAnswers, InterviewQuestion } from "../interview.schemas"
import type { ProjectInterviewView } from "../interview.types"

const directionLabels = {
  undecided: "Направление уточним позже",
  python: "Python",
  python_backend: "Python Backend",
  web_development: "Веб-разработка",
} as const

const levelLabels = {
  beginner: "Начинаю с нуля",
  foundations: "Знаю основы",
  small_projects: "Делал небольшие проекты",
} as const

const formatLabels = {
  text: "Текст",
  video: "Видео",
  interactive: "Интерактивный формат",
  mixed: "Смешанный формат",
} as const

interface ProjectSetupFlowProps {
  projectId: string
  projectTitle: string
  initialInterview: ProjectInterviewView | null
}

interface AnswerFormValues {
  answers: InterviewAnswers
}

export function ProjectSetupFlow({
  projectId,
  projectTitle,
  initialInterview,
}: ProjectSetupFlowProps) {
  const router = useRouter()
  const [interview, setInterview] = useState(initialInterview)
  const [step, setStep] = useState(0)
  const [pendingAction, setPendingAction] = useState<
    "starting" | "questions" | "saving" | "completing" | "roadmap" | null
  >(null)
  const form = useForm<AnswerFormValues>({
    defaultValues: { answers: initialInterview?.answers ?? {} },
  })

  const questions = interview?.questions ?? []
  const currentQuestion = questions[step]
  const progress = questions.length === 0 ? 0 : Math.round(((step + 1) / questions.length) * 100)
  const isWorking = pendingAction !== null
  const validationWarnings = interview?.validatorResult?.warnings ?? []

  function applyInterview(nextInterview: ProjectInterviewView) {
    form.reset({ answers: nextInterview.answers })
    setStep(0)
    setInterview(nextInterview)
  }

  async function startInterview() {
    setPendingAction("starting")
    const questionPhase = window.setTimeout(() => setPendingAction("questions"), 1_200)
    const result = await startProjectInterviewAction(projectId)
    window.clearTimeout(questionPhase)
    setPendingAction(null)
    if (result.status === "error") {
      toast.error(result.message)
      return
    }
    applyInterview(result.interview)
    toast.success(result.message ?? "Вопросы подготовлены.")
  }

  async function saveAnswers(nextStep?: number) {
    setPendingAction("saving")
    const result = await saveProjectInterviewAnswersAction(projectId, form.getValues().answers)
    setPendingAction(null)
    if (result.status === "error") {
      toast.error(result.message)
      return
    }
    applyInterview(result.interview)
    if (nextStep !== undefined) setStep(nextStep)
    toast.success(result.message ?? "Ответы сохранены.")
  }

  async function completeInterview() {
    setPendingAction("roadmap")
    const result = await completeProjectInterviewAction(projectId, form.getValues().answers)
    setPendingAction(null)
    if (result.status === "error") {
      toast.error(result.message)
      return
    }
    applyInterview(result.interview)
    toast.success(result.message ?? "Профиль обучения готов.")
    setPendingAction("completing")
    const roadmapResult = await generateRoadmapAction(projectId)
    setPendingAction(null)
    if (roadmapResult.status === "error") toast.error(roadmapResult.message)
    router.push(`/projects/${projectId}/roadmap`)
    router.refresh()
  }

  if (pendingAction === "starting") return <MentorGenerationState operation="goal" />
  if (pendingAction === "questions") return <MentorGenerationState operation="interview" />
  if (pendingAction === "completing") return <MentorGenerationState operation="profile" />
  if (pendingAction === "roadmap") return <MentorGenerationState operation="roadmap" />

  if (!interview || interview.status === "pending") {
    return (
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Настроим обучение под вашу цель</CardTitle>
          <CardDescription>
            Учебный помощник изучит цель «{projectTitle}» и задаст несколько уточняющих вопросов.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={() => void startInterview()} disabled={isWorking}>
            {isWorking ? "Изучаем цель…" : "Начать настройку"}
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (interview.status === "failed") {
    const isInvalidGoal = interview.validatorResult?.isValid === false
    return (
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>
            {isInvalidGoal ? "Нужно уточнить цель" : "Не удалось подготовить вопросы"}
          </CardTitle>
          <CardDescription>
            {isInvalidGoal
              ? "Сначала сделаем цель понятной и реалистичной, а затем продолжим настройку."
              : "Ваши данные сохранены. Можно повторить попытку позже."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant={isInvalidGoal ? "default" : "destructive"}>
            <AlertTitle>
              {isInvalidGoal ? "Рекомендация" : "Проверка временно недоступна"}
            </AlertTitle>
            <AlertDescription className="space-y-2">
              <p>
                {interview.validatorResult?.clarification ?? "Попробуйте повторить попытку позже."}
              </p>
              {validationWarnings.length > 0 ? (
                <ul className="list-disc space-y-1 pl-4">
                  {validationWarnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              ) : null}
            </AlertDescription>
          </Alert>
          {interview.validatorResult?.normalizedGoal ? (
            <div className="rounded-lg border bg-muted/40 p-4 text-sm">
              <p className="font-medium">Предлагаемая формулировка</p>
              <p className="mt-1 text-muted-foreground">
                {interview.validatorResult.normalizedGoal}
              </p>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-3">
            {isInvalidGoal ? (
              <Button asChild variant="outline">
                <Link href={`/projects/${projectId}`}>Изменить цель</Link>
              </Button>
            ) : null}
            <Button onClick={() => void startInterview()} disabled={isWorking}>
              {isWorking ? "Повторяем…" : "Повторить попытку"}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (interview.status === "completed" && interview.learningProfile) {
    return <LearningProfileSummary profile={interview.learningProfile} projectId={projectId} />
  }

  if (!currentQuestion) {
    return (
      <Alert variant="destructive" className="max-w-2xl">
        <AlertTitle>Вопросы недоступны</AlertTitle>
        <AlertDescription>Запустите подготовку вопросов ещё раз.</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Уточним детали</CardTitle>
            <span className="text-sm text-muted-foreground">
              Вопрос {step + 1} из {questions.length}
            </span>
          </div>
          <Progress value={progress} aria-label={`Прогресс настройки: ${progress}%`} />
          {interview.validatorResult ? (
            <CardDescription>{interview.validatorResult.normalizedGoal}</CardDescription>
          ) : null}
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              className="space-y-6"
              onSubmit={(event) => {
                event.preventDefault()
                if (step === questions.length - 1) void completeInterview()
                else void saveAnswers(step + 1)
              }}
            >
              <QuestionField form={form} question={currentQuestion} disabled={isWorking} />
              <div className="flex flex-wrap justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isWorking || step === 0}
                  onClick={() => setStep((current) => Math.max(current - 1, 0))}
                >
                  Назад
                </Button>
                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isWorking}
                    onClick={() => void saveAnswers()}
                  >
                    {pendingAction === "saving" ? "Сохраняем…" : "Сохранить"}
                  </Button>
                  <Button type="submit" disabled={isWorking}>
                    {step === questions.length - 1 ? "Завершить настройку" : "Продолжить"}
                  </Button>
                </div>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Сохранено ответов: {Object.keys(interview.answers).length} из {questions.length}
      </p>
    </div>
  )
}

function QuestionField({
  form,
  question,
  disabled,
}: {
  form: ReturnType<typeof useForm<AnswerFormValues>>
  question: InterviewQuestion
  disabled: boolean
}) {
  const name = `answers.${question.id}` as const
  const value = form.watch(name)
  const options = question.options ?? []

  return (
    <fieldset className="space-y-4" disabled={disabled}>
      <legend className="text-lg font-medium leading-7">
        {question.text} {question.required ? <span className="text-destructive">*</span> : null}
      </legend>
      {question.type === "text" ? (
        <Textarea
          value={typeof value === "string" ? value : ""}
          onChange={(event) => form.setValue(name, event.target.value, { shouldDirty: true })}
          placeholder="Напишите ответ"
          rows={5}
        />
      ) : null}
      {question.type === "number" ? (
        <Input
          type="number"
          inputMode="numeric"
          value={typeof value === "string" ? value : ""}
          onChange={(event) => form.setValue(name, event.target.value, { shouldDirty: true })}
          placeholder="Введите число"
        />
      ) : null}
      {question.type === "single_choice" ? (
        <RadioGroup
          value={typeof value === "string" ? value : null}
          onValueChange={(nextValue) => form.setValue(name, nextValue, { shouldDirty: true })}
        >
          {options.map((option) => (
            <label
              key={option}
              className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors hover:bg-muted/50"
            >
              <RadioGroupItem value={option} />
              {option}
            </label>
          ))}
        </RadioGroup>
      ) : null}
      {question.type === "multiple_choice" ? (
        <div className="space-y-3">
          {options.map((option) => {
            const selected = Array.isArray(value) ? value : []
            const checkboxId = `${question.id}-${option}`
            return (
              <label
                key={option}
                htmlFor={checkboxId}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2 text-sm"
              >
                <Checkbox
                  id={checkboxId}
                  checked={selected.includes(option)}
                  onCheckedChange={(checked) => {
                    const next = checked
                      ? [...selected, option]
                      : selected.filter((selectedOption) => selectedOption !== option)
                    form.setValue(name, next, { shouldDirty: true })
                  }}
                />
                {option}
              </label>
            )
          })}
        </div>
      ) : null}
      {question.type === "select" ? (
        <Select
          {...(typeof value === "string" ? { value } : {})}
          onValueChange={(nextValue) => form.setValue(name, nextValue, { shouldDirty: true })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Выберите вариант" />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
    </fieldset>
  )
}

function LearningProfileSummary({
  profile,
  projectId,
}: {
  profile: NonNullable<ProjectInterviewView["learningProfile"]>
  projectId: string
}) {
  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Ваш учебный профиль готов</CardTitle>
        <CardDescription>{profile.summary}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <dl className="grid gap-4 sm:grid-cols-2">
          <ProfileItem label="Цель" value={profile.goal} />
          <ProfileItem label="Направление" value={directionLabels[profile.direction]} />
          <ProfileItem label="Текущий уровень" value={levelLabels[profile.currentLevel]} />
          <ProfileItem label="Время в неделю" value={`${profile.weeklyHours} ч`} />
          <ProfileItem
            label="Предпочтительный формат"
            value={formatLabels[profile.preferredFormat]}
          />
          <ProfileItem label="Результат" value={profile.targetOutcome} />
        </dl>
        <ProfileList label="Уже знакомые темы" values={profile.knownTopics} />
        <ProfileList label="Что стоит повторить" values={profile.missingPrerequisites} />
        <ProfileList label="Ограничения" values={profile.constraints} />
        <Button asChild>
          <Link href={`/projects/${projectId}/roadmap`}>Открыть учебный маршрут</Link>
        </Button>
      </CardContent>
    </Card>
  )
}

function ProfileItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-medium">{value}</dd>
    </div>
  )
}

function ProfileList({ label, values }: { label: string; values: string[] }) {
  if (values.length === 0) return null
  return (
    <div>
      <p className="text-sm font-medium">{label}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {values.map((value) => (
          <li key={value}>{value}</li>
        ))}
      </ul>
    </div>
  )
}
