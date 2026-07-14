"use client"

import { useCallback, useEffect, useMemo, useState, useTransition } from "react"
import { CheckCircle2, FileText, RefreshCw, Send, Sparkles } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@learn2future/ui/components/ui/alert"
import { Badge } from "@learn2future/ui/components/ui/badge"
import { Button } from "@learn2future/ui/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"
import { Checkbox } from "@learn2future/ui/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@learn2future/ui/components/ui/dialog"
import { Form } from "@learn2future/ui/components/ui/form"
import { Input } from "@learn2future/ui/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@learn2future/ui/components/ui/radio-group"
import { Skeleton } from "@learn2future/ui/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@learn2future/ui/components/ui/tabs"
import { Textarea } from "@learn2future/ui/components/ui/textarea"

import {
  ensurePracticeTaskAction,
  regeneratePracticeTaskAction,
  savePracticeDraftAction,
  submitPracticeSubmissionAction,
} from "../actions"
import { retryPracticeEvaluationAction } from "../../evaluations/actions"
import { EvaluationResult } from "./evaluation-result"
import type {
  EvaluationView,
  PracticeActionResult,
  PracticeSubmissionView,
  PracticeTaskView,
} from "../practice.types"

const submissionLabels: Record<string, string> = {
  text: "Текст",
  code: "Код",
  structured_answers: "Структурированный ответ",
  multiple_choice: "Выбор ответа",
  file: "Файл",
  link: "Ссылка",
  text_with_code: "Текст и код",
}

export function PracticePanel({ projectId, nodeId }: { projectId: string; nodeId: string }) {
  const [result, setResult] = useState<PracticeActionResult | null>(null)
  const [pending, startTransition] = useTransition()
  const load = useCallback(
    () =>
      startTransition(async () => {
        const next = await ensurePracticeTaskAction(projectId, nodeId)
        setResult(next)
        if (next.status === "ready" && next.message) toast.success(next.message)
      }),
    [nodeId, projectId],
  )
  useEffect(() => {
    load()
  }, [load])
  if (!result || result.status === "generating") return <PracticeLoading />
  if (result.status === "error")
    return <PracticeError message={result.message} onRetry={load} pending={pending} />
  if (result.status === "ready")
    return (
      <PracticeContent
        key={`${result.task.id}-${result.submission?.id ?? "new"}-${result.evaluation?.score ?? "pending"}`}
        projectId={projectId}
        nodeId={nodeId}
        initial={result}
        onResult={setResult}
      />
    )
  return null
}

function PracticeContent({
  projectId,
  nodeId,
  initial,
  onResult,
}: {
  projectId: string
  nodeId: string
  initial: Extract<PracticeActionResult, { status: "ready" }>
  onResult: (result: PracticeActionResult) => void
}) {
  const [task, setTask] = useState<PracticeTaskView>(initial.task)
  const [submission, setSubmission] = useState<PracticeSubmissionView | null>(initial.submission)
  const evaluation: EvaluationView | null = initial.evaluation
  const [submissionType, setSubmissionType] = useState(
    initial.submission?.submissionType ?? initial.task.submissionTypes[0] ?? "text",
  )
  const [textContent, setTextContent] = useState(initial.submission?.textContent ?? "")
  const [codeContent, setCodeContent] = useState(initial.submission?.codeContent ?? "")
  const [structuredText, setStructuredText] = useState(
    initial.submission?.structuredAnswers
      ? JSON.stringify(initial.submission.structuredAnswers, null, 2)
      : "",
  )
  const [externalLink, setExternalLink] = useState(initial.submission?.externalLink ?? "")
  const [checked, setChecked] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const form = useForm()
  const isFinal =
    ["submitted", "evaluating", "evaluation_failed"].includes(submission?.status ?? "") ||
    evaluation?.status === "passed"
  const input = useMemo(
    () => ({
      submissionType,
      textContent: textContent || null,
      codeContent: codeContent || null,
      structuredAnswers: parseStructuredAnswers(structuredText),
      externalLink: externalLink || null,
      selfExplanation: null,
    }),
    [codeContent, externalLink, structuredText, submissionType, textContent],
  )
  function save(mode: "draft" | "submitted") {
    startTransition(async () => {
      const next =
        mode === "draft"
          ? await savePracticeDraftAction(projectId, nodeId, task.id, input)
          : await submitPracticeSubmissionAction(projectId, nodeId, task.id, input)
      if (next.status === "saved" || next.status === "submitted") {
        setSubmission(next.submission)
        toast.success(next.message)
      } else if (next.status === "ready") {
        onResult(next)
        toast.success(next.evaluation?.status === "passed" ? "Тема пройдена." : "Проверка готова.")
      } else if (next.status === "error") toast.error(next.message)
      else onResult(next)
    })
  }
  function regenerate() {
    startTransition(async () => {
      const next = await regeneratePracticeTaskAction(projectId, nodeId, true)
      setDialogOpen(false)
      if (next.status === "ready") {
        setTask(next.task)
        setSubmission(next.submission)
        setSubmissionType(next.task.submissionTypes[0] ?? "text")
        setTextContent("")
        setCodeContent("")
        setStructuredText("")
        setExternalLink("")
        toast.success("Новая версия задания готова.")
      } else if (next.status === "error") toast.error(next.message)
      else onResult(next)
    })
  }
  function retryEvaluation() {
    if (!submission) return
    startTransition(async () => {
      const result = await retryPracticeEvaluationAction(projectId, nodeId, task.id, submission.id)
      if (result.status === "error") toast.error(result.message)
      else onResult(await ensurePracticeTaskAction(projectId, nodeId))
    })
  }
  return (
    <section className="space-y-4" aria-labelledby="practice-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-primary">Практика</p>
          <h2 id="practice-title" className="text-2xl font-semibold tracking-tight">
            Закрепите тему
          </h2>
        </div>
        <Badge variant={isFinal ? "secondary" : "outline"}>
          Попытка {submission?.attemptNumber ?? 1}
        </Badge>
      </div>
      {isFinal && !evaluation && (
        <Alert aria-live="polite">
          <CheckCircle2 className="size-4" />
          <AlertTitle>{submission?.status === "evaluating" ? "Проверяем ответ" : "Ответ отправлен"}</AlertTitle>
          <AlertDescription>
            {submission?.status === "evaluating"
              ? "Результат появится на этой странице после завершения проверки."
              : "Ответ сохранён и ожидает проверки."}
          </AlertDescription>
        </Alert>
      )}
      {submission?.status === "evaluation_failed" && (
        <Alert variant="destructive">
          <AlertTitle>Проверку пока не удалось завершить</AlertTitle>
          <AlertDescription className="mt-2 space-y-3">
            <p>Ответ сохранён. Это не считается неверной попыткой.</p>
            <Button variant="outline" disabled={pending} onClick={retryEvaluation}>
              Повторить проверку
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {evaluation && <EvaluationResult evaluation={evaluation} task={task} />}
      <Tabs defaultValue="task" className="space-y-4">
        <TabsList>
          <TabsTrigger value="task">Задание</TabsTrigger>
          <TabsTrigger value="rubric">Критерии</TabsTrigger>
        </TabsList>
        <TabsContent value="task" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap gap-2">
                <Badge>{task.taskType.replaceAll("_", " ")}</Badge>
                <Badge variant="secondary">{task.difficulty}</Badge>
              </div>
              <CardTitle>{task.title}</CardTitle>
              <CardDescription>{task.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="whitespace-pre-wrap leading-7 text-muted-foreground">
                {task.instructions}
              </p>
              <div>
                <h3 className="font-medium">Требования</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {task.requirements.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              {task.starterContent && (
                <pre className="max-w-full overflow-x-auto rounded-md bg-muted p-4 text-sm">
                  <code className="whitespace-pre">{task.starterContent}</code>
                </pre>
              )}
              {task.examples.length > 0 && (
                <div>
                  <h3 className="font-medium">Подсказки</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {task.examples.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {task.toolRequirements.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  Инструменты: {task.toolRequirements.join(", ")}
                </p>
              )}
            </CardContent>
          </Card>
          {!isFinal && (
            <Form {...form}>
              <form className="space-y-4" onSubmit={(event) => event.preventDefault()}>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Ваш ответ</CardTitle>
                    <CardDescription>
                      Черновик остаётся сохранённым при повторном открытии страницы.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <RadioGroup
                      value={submissionType}
                      onValueChange={setSubmissionType}
                      className="flex flex-wrap gap-3"
                    >
                      {task.submissionTypes.map((type) => (
                        <label key={type} className="flex items-center gap-2 text-sm">
                          <RadioGroupItem value={type} id={`submission-${type}`} />
                          {submissionLabels[type]}
                        </label>
                      ))}
                    </RadioGroup>
                    {(submissionType === "text" || submissionType === "text_with_code") && (
                      <Textarea
                        value={textContent}
                        onChange={(event) => setTextContent(event.target.value)}
                        maxLength={12000}
                        rows={8}
                        placeholder="Напишите ответ…"
                      />
                    )}
                    {(submissionType === "code" || submissionType === "text_with_code") && (
                      <Textarea
                        value={codeContent}
                        onChange={(event) => setCodeContent(event.target.value)}
                        maxLength={24000}
                        rows={10}
                        className="font-mono text-sm"
                        placeholder="Вставьте код. Он не будет выполнен на этом этапе."
                      />
                    )}
                    {(submissionType === "structured_answers" ||
                      submissionType === "multiple_choice") && (
                      <Textarea
                        value={structuredText}
                        onChange={(event) => setStructuredText(event.target.value)}
                        rows={6}
                        placeholder='JSON, например {"answer":"..."}'
                      />
                    )}
                    {submissionType === "link" && (
                      <Input
                        type="url"
                        value={externalLink}
                        onChange={(event) => setExternalLink(event.target.value)}
                        placeholder="https://…"
                      />
                    )}
                    {submissionType === "file" && (
                      <Alert>
                        <FileText className="size-4" />
                        <AlertTitle>Файлы будут подключены позже</AlertTitle>
                        <AlertDescription>
                          Сохранение файлов пока не включено; выберите другой доступный формат.
                        </AlertDescription>
                      </Alert>
                    )}
                    <label className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(value) => setChecked(value === true)}
                      />
                      Я сверил ответ с требованиями.
                    </label>
                    <div className="flex flex-wrap gap-3">
                      <Button
                        type="button"
                        aria-label="Отправить на проверку"
                        variant="outline"
                        disabled={pending}
                        onClick={() => save("draft")}
                      >
                        Сохранить черновик
                      </Button>
                      <Button
                        type="button"
                        disabled={pending || !checked || submissionType === "file"}
                        onClick={() => save("submitted")}
                      >
                        <Send className="mr-2 size-4" />
                        Отправить на проверку
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </form>
            </Form>
          )}
        </TabsContent>
        <TabsContent value="rubric">
          <Card>
            <CardHeader>
              <CardTitle>Как будет проверяться работа</CardTitle>
              <CardDescription>
                Нужно набрать не менее {task.passingScore}%; обязательные критерии учитываются
                отдельно.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {task.rubric.criteria.map((criterion) => (
                <div key={criterion.id} className="rounded-md border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-medium">{criterion.name}</h3>
                    <Badge variant="outline">{criterion.weight}%</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{criterion.description}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Ожидается: {criterion.evidenceExpected.join(", ")}
                    {criterion.required ? " · обязательно" : ""}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      {!isFinal && (
        <Button variant="ghost" disabled={pending} onClick={() => setDialogOpen(true)}>
          <RefreshCw className="mr-2 size-4" />
          Сгенерировать другую версию
        </Button>
      )}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Создать другое задание?</DialogTitle>
            <DialogDescription>
              Текущая версия будет сохранена в архиве. Черновик относится к текущей версии.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Отмена
            </Button>
            <Button disabled={pending} onClick={regenerate}>
              Создать новую версию
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
function parseStructuredAnswers(value: string): Record<string, string> | null {
  try {
    const parsed: unknown = JSON.parse(value)
    return typeof parsed === "object" &&
      parsed !== null &&
      !Array.isArray(parsed) &&
      Object.values(parsed).every((item) => typeof item === "string")
      ? (parsed as Record<string, string>)
      : null
  } catch {
    return null
  }
}
function PracticeLoading() {
  return (
    <section className="space-y-4">
      <Skeleton className="h-8 w-44" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-52 w-full" />
    </section>
  )
}
function PracticeError({
  message,
  onRetry,
  pending,
}: {
  message: string
  onRetry: () => void
  pending: boolean
}) {
  return (
    <Alert variant="destructive">
      <Sparkles className="size-4" />
      <AlertTitle>Практика пока недоступна</AlertTitle>
      <AlertDescription className="mt-2 space-y-3">
        <p>{message}</p>
        <Button variant="outline" disabled={pending} onClick={onRetry}>
          Попробовать снова
        </Button>
      </AlertDescription>
    </Alert>
  )
}
