"use client"

import Link from "next/link"
import { useCallback, useEffect, useState, useTransition } from "react"
import { AlertCircle, ArrowLeft, BookOpenCheck, RefreshCw } from "lucide-react"
import { toast } from "sonner"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@learn2future/ui/components/ui/accordion"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@learn2future/ui/components/ui/dialog"
import { Progress } from "@learn2future/ui/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@learn2future/ui/components/ui/select"
import { Separator } from "@learn2future/ui/components/ui/separator"
import { Skeleton } from "@learn2future/ui/components/ui/skeleton"

import { ensureLessonAction, regenerateLessonAction } from "../actions"
import type { LessonActionResult, LessonView } from "../lesson.types"
import { PracticePanel } from "../../practice/components/practice-panel"

const reasons = [
  { value: "too_difficult", label: "Слишком сложно" },
  { value: "too_easy", label: "Слишком просто" },
  { value: "unclear", label: "Недостаточно понятно" },
  { value: "incorrect", label: "Есть неточность" },
  { value: "different_example", label: "Нужен другой пример" },
] as const

export function LessonWorkspace({
  projectId,
  nodeId,
  nodeTitle,
}: {
  projectId: string
  nodeId: string
  nodeTitle: string
}) {
  const [result, setResult] = useState<LessonActionResult | null>(null)
  const [reason, setReason] = useState<(typeof reasons)[number]["value"]>("unclear")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const load = useCallback(
    () =>
      startTransition(async () => {
        const next = await ensureLessonAction(projectId, nodeId)
        setResult(next)
        if (next.status === "error") toast.error(next.message)
        else if (next.status === "ready" && next.message) toast.success(next.message)
      }),
    [projectId, nodeId],
  )
  useEffect(() => {
    load()
  }, [load]) // Opening this route is the explicit on-demand lesson request.
  const lesson = result?.status === "ready" ? result.lesson : null
  function regenerate(confirmed = false) {
    startTransition(async () => {
      const next = await regenerateLessonAction(projectId, nodeId, reason, confirmed)
      if (next.status === "confirmation_required") {
        setDialogOpen(true)
        return
      }
      setResult(next)
      if (next.status === "ready") toast.success("Новая версия урока готова.")
      else if (next.status === "error") toast.error(next.message)
    })
  }
  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost">
          <Link href={`/projects/${projectId}/roadmap`}>
            <ArrowLeft className="mr-2 size-4" />К roadmap
          </Link>
        </Button>
        <Badge variant="secondary">Тема: {nodeTitle}</Badge>
      </div>
      {!result || result.status === "generating" ? (
        <LessonLoading />
      ) : result.status === "error" ? (
        <LessonError message={result.message} onRetry={load} pending={pending} />
      ) : lesson ? (
        <LessonContent
          lesson={lesson}
          projectId={projectId}
          nodeId={nodeId}
          pending={pending}
          onRegenerate={() => regenerate()}
          dialogOpen={dialogOpen}
          setDialogOpen={setDialogOpen}
          reason={reason}
          setReason={setReason}
          onConfirmed={() => {
            setDialogOpen(false)
            regenerate(true)
          }}
        />
      ) : null}
    </div>
  )
}

function LessonContent({
  lesson,
  projectId,
  nodeId,
  pending,
  onRegenerate,
  dialogOpen,
  setDialogOpen,
  reason,
  setReason,
  onConfirmed,
}: {
  lesson: LessonView
  projectId: string
  nodeId: string
  pending: boolean
  onRegenerate: () => void
  dialogOpen: boolean
  setDialogOpen: (open: boolean) => void
  reason: string
  setReason: (value: (typeof reasons)[number]["value"]) => void
  onConfirmed: () => void
}) {
  return (
    <>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>В процессе</Badge>
          <Badge variant="outline">Версия {lesson.generationVersion}</Badge>
        </div>
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          {lesson.title}
        </h1>
        <p className="text-lg leading-8 text-muted-foreground">{lesson.introduction}</p>
        <Progress value={20} aria-label="Прогресс темы" />
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Цели урока</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {lesson.learningObjectives.map((item) => (
              <li key={item} className="flex gap-2">
                <BookOpenCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <Accordion
        type="multiple"
        defaultValue={lesson.sections.map((_, index) => `section-${index}`)}
        className="rounded-lg border px-5"
      >
        {lesson.sections.map((section, index) => (
          <AccordionItem key={section.heading} value={`section-${index}`}>
            <AccordionTrigger>{section.heading}</AccordionTrigger>
            <AccordionContent>
              <p className="whitespace-pre-wrap leading-7 text-muted-foreground">
                {section.content}
              </p>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      {lesson.examples.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Примеры</h2>
          {lesson.examples.map((example) => (
            <Card key={example.title}>
              <CardHeader>
                <CardTitle className="text-base">{example.title}</CardTitle>
                <CardDescription>{example.description}</CardDescription>
              </CardHeader>
              {example.code && (
                <CardContent>
                  <pre className="max-w-full overflow-x-auto rounded-md bg-muted p-4 text-sm">
                    <code className="whitespace-pre">{example.code}</code>
                  </pre>
                  {example.language && (
                    <p className="mt-2 text-xs text-muted-foreground">{example.language}</p>
                  )}
                </CardContent>
              )}
            </Card>
          ))}
        </section>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Частые ошибки</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
            {lesson.commonMistakes.map((mistake) => (
              <li key={mistake}>{mistake}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Проверьте понимание</CardTitle>
          <CardDescription>Ответы и оценка появятся на этапе практики.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {lesson.knowledgeCheck.map((question, index) => (
            <div key={question.id}>
              <p className="font-medium">
                {index + 1}. {question.question}
              </p>
              {question.options && (
                <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                  {question.options.map((option) => (
                    <li key={option}>• {option}</li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                Понятия: {question.expectedConcepts.join(", ")}
              </p>
              {index < lesson.knowledgeCheck.length - 1 && <Separator className="mt-4" />}
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Итог</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="leading-7 text-muted-foreground">{lesson.summary}</p>
        </CardContent>
      </Card>
      <PracticePanel projectId={projectId} nodeId={nodeId} />
      <div className="flex flex-wrap gap-3">
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" disabled={pending} onClick={onRegenerate}>
              <RefreshCw className="mr-2 size-4" />
              Перегенерировать
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Создать новую версию урока?</DialogTitle>
              <DialogDescription>Предыдущая версия будет сохранена в архиве.</DialogDescription>
            </DialogHeader>
            <Select
              value={reason}
              onValueChange={(value) => setReason(value as (typeof reasons)[number]["value"])}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {reasons.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Отмена
              </Button>
              <Button onClick={onConfirmed}>Создать новую версию</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>
  )
}
function LessonLoading() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-36 w-full" />
      <Skeleton className="h-56 w-full" />
    </div>
  )
}
function LessonError({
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
      <AlertCircle className="size-4" />
      <AlertTitle>Урок пока недоступен</AlertTitle>
      <AlertDescription className="mt-2 space-y-3">
        <p>{message}</p>
        <Button variant="outline" onClick={onRetry} disabled={pending}>
          Попробовать снова
        </Button>
      </AlertDescription>
    </Alert>
  )
}
