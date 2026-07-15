"use client"

import Link from "next/link"
import { useCallback, useEffect, useState, useTransition } from "react"
import { AlertCircle, ArrowLeft, BookOpenCheck, Clipboard, List, RefreshCw } from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@learn2future/ui/components/ui/alert"
import { Button } from "@learn2future/ui/components/ui/button"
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@learn2future/ui/components/ui/sheet"
import { Skeleton } from "@learn2future/ui/components/ui/skeleton"

import { PracticePanel } from "../../practice/components/practice-panel"
import { ensureLessonAction, regenerateLessonAction } from "../actions"
import type { LessonActionResult, LessonView } from "../lesson.types"

const reasons = [
  { value: "too_difficult", label: "Слишком сложно" },
  { value: "too_easy", label: "Слишком просто" },
  { value: "unclear", label: "Нужно объяснить иначе" },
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
  }, [load])

  const lesson = result?.status === "ready" ? result.lesson : null

  function regenerate(confirmed = false) {
    startTransition(async () => {
      const next = await regenerateLessonAction(projectId, nodeId, reason, confirmed)
      if (next.status === "confirmation_required") {
        setDialogOpen(true)
        return
      }
      setResult(next)
      if (next.status === "ready") toast.success("Материал обновлён.")
      else if (next.status === "error") toast.error(next.message)
    })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" className="-ml-3">
          <Link href={`/projects/${projectId}/roadmap`}>
            <ArrowLeft className="size-4" aria-hidden="true" />К учебному маршруту
          </Link>
        </Button>
        <span className="text-sm text-muted-foreground">Текущая тема: {nodeTitle}</span>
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
  reason: (typeof reasons)[number]["value"]
  setReason: (value: (typeof reasons)[number]["value"]) => void
  onConfirmed: () => void
}) {
  const [tocOpen, setTocOpen] = useState(false)
  const contents = (
    <ol className="space-y-2 text-sm text-muted-foreground">
      {lesson.sections.map((section, index) => (
        <li key={section.heading}>
          <a
            href={`#lesson-section-${index}`}
            onClick={() => setTocOpen(false)}
            className="hover:text-foreground"
          >
            {section.heading}
          </a>
        </li>
      ))}
    </ol>
  )
  return (
    <>
      <header className="mx-auto max-w-[50rem] space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">Урок · текущая тема</span>
          <Sheet open={tocOpen} onOpenChange={setTocOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="sm" className="lg:hidden">
                <List aria-hidden="true" /> Содержание
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>В этом уроке</SheetTitle>
              </SheetHeader>
              <div className="mt-6">{contents}</div>
            </SheetContent>
          </Sheet>
        </div>
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          {lesson.title}
        </h1>
        <p className="text-pretty text-lg leading-8 text-muted-foreground">{lesson.introduction}</p>
        <div className="max-w-xl space-y-2">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Тема открыта</span>
            <span>Следующий шаг — задание</span>
          </div>
          <Progress value={50} aria-label="Прогресс по текущей теме" />
        </div>
      </header>

      <section className="mx-auto max-w-[50rem] border-l-2 border-primary bg-muted/40 px-5 py-4">
        <h2 className="font-medium">Цель урока</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          После материала вы сможете применить эти знания в задании.
        </p>
        <ul className="mt-4 space-y-3">
          {lesson.learningObjectives.map((item) => (
            <li key={item} className="flex gap-3 text-base leading-7">
              <BookOpenCheck className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section
        className="mx-auto grid max-w-[64rem] gap-10 lg:grid-cols-[minmax(0,50rem)_12rem]"
        aria-label="Содержание урока"
      >
        <div className="min-w-0 space-y-8">
          <div className="space-y-5 text-[1rem] leading-8">
            {lesson.sections.map((section, index) => (
              <section key={section.heading} id={`lesson-section-${index}`}>
                <h2 className="mb-3 text-xl font-semibold tracking-tight">{section.heading}</h2>
                <p className="whitespace-pre-wrap text-pretty text-foreground/90">
                  {section.content}
                </p>
              </section>
            ))}
          </div>

          {lesson.examples.length > 0 ? (
            <section className="space-y-4">
              <h2 className="text-xl font-semibold">Примеры</h2>
              {lesson.examples.map((example) => (
                <article key={example.title} className="border-l-2 border-border pl-5">
                  <h3 className="text-base font-medium">{example.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{example.description}</p>
                  {example.code ? (
                    <div className="mt-3">
                      <CodeBlock code={example.code} />
                      {example.language ? (
                        <p className="mt-2 text-sm text-muted-foreground">{example.language}</p>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              ))}
            </section>
          ) : null}

          {lesson.commonMistakes.length > 0 ? (
            <section className="border-l-2 border-warning bg-muted/40 px-5 py-4">
              <h2 className="font-medium">Частые ошибки</h2>
              <div className="mt-3">
                <ul className="list-disc space-y-2 pl-5 text-base leading-7 text-muted-foreground">
                  {lesson.commonMistakes.map((mistake) => (
                    <li key={mistake}>{mistake}</li>
                  ))}
                </ul>
              </div>
            </section>
          ) : null}

          {lesson.knowledgeCheck.length > 0 ? (
            <section className="border-l-2 border-border bg-muted/40 px-5 py-4">
              <h2 className="font-medium">Проверьте себя</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Ответьте мысленно — проверка будет в практическом задании.
              </p>
              <div className="mt-4 space-y-4">
                {lesson.knowledgeCheck.map((question, index) => (
                  <div key={question.id}>
                    <p className="font-medium leading-7">
                      {index + 1}. {question.question}
                    </p>
                    {question.options ? (
                      <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                        {question.options.map((option) => (
                          <li key={option}>• {option}</li>
                        ))}
                      </ul>
                    ) : null}
                    {index < lesson.knowledgeCheck.length - 1 ? (
                      <Separator className="mt-4" />
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <section className="border-t border-border/70 pt-7">
            <h2 className="font-medium">Краткий итог</h2>
            <div className="mt-3">
              <p className="text-base leading-7 text-muted-foreground">{lesson.summary}</p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild>
                <a href="#practice-title">Перейти к заданию</a>
              </Button>
              <Button asChild variant="ghost">
                <Link href={`/projects/${projectId}/roadmap`}>К маршруту</Link>
              </Button>
            </div>
          </section>

          <PracticePanel projectId={projectId} nodeId={nodeId} />
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-6 border-l border-border pl-4">
            <p className="text-sm font-medium">В этом уроке</p>
            <div className="mt-3">{contents}</div>
          </div>
        </aside>
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="ghost" disabled={pending} onClick={onRegenerate}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Обновить материал
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Обновить учебный материал?</DialogTitle>
            <DialogDescription>
              Текущая версия сохранится в архиве, а для темы будет подготовлен новый вариант.
            </DialogDescription>
          </DialogHeader>
          <Select value={reason} onValueChange={(value) => setReason(value as typeof reason)}>
            <SelectTrigger aria-label="Причина обновления материала">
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
            <Button onClick={onConfirmed}>Подготовить новый вариант</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function CodeBlock({ code }: { code: string }) {
  return (
    <div className="relative">
      <pre className="max-w-full overflow-x-auto rounded-lg bg-muted px-4 py-4 pr-12 text-sm leading-6">
        <code className="whitespace-pre">{code}</code>
      </pre>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="absolute right-2 top-2"
        aria-label="Скопировать код"
        onClick={() =>
          void navigator.clipboard.writeText(code).then(() => toast.success("Код скопирован."))
        }
      >
        <Clipboard aria-hidden="true" />
      </Button>
    </div>
  )
}

function LessonLoading() {
  return (
    <section className="space-y-5" aria-live="polite" aria-label="Подготавливаем материал по теме">
      <p className="text-sm text-muted-foreground">Создаём материал по теме…</p>
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-36 w-full" />
      <Skeleton className="h-56 w-full" />
    </section>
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
      <AlertTitle>Не удалось подготовить урок</AlertTitle>
      <AlertDescription className="mt-2 space-y-3">
        <p>{message}</p>
        <p>Можно повторить попытку или открыть другой доступный этап.</p>
        <Button variant="outline" onClick={onRetry} disabled={pending}>
          Повторить попытку
        </Button>
      </AlertDescription>
    </Alert>
  )
}
