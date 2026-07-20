"use client"

import Link from "next/link"
import { useCallback, useEffect, useState, useTransition } from "react"
import { ArrowLeft, BookOpenCheck, Clipboard, List, RefreshCw } from "lucide-react"
import { toast } from "sonner"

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
import {
  MentorGenerationErrorState,
  MentorGenerationState,
} from "@/components/mentor-generation-state"
import type { Locale } from "@/i18n"
import { getLearnerMessages } from "@/i18n/learner"

import { PracticePanel } from "../../practice/components/practice-panel"
import { ensureLessonAction, regenerateLessonAction } from "../actions"
import type { LessonActionCode, LessonActionResult, LessonView } from "../lesson.types"

const reasons = [
  { value: "too_difficult", messageKey: "reasonTooDifficult" },
  { value: "too_easy", messageKey: "reasonTooEasy" },
  { value: "unclear", messageKey: "reasonUnclear" },
  { value: "incorrect", messageKey: "reasonIncorrect" },
  { value: "different_example", messageKey: "reasonDifferentExample" },
] as const

type LessonCopy = ReturnType<typeof getLearnerMessages>["lesson"]

function getLessonActionMessage(code: LessonActionCode, copy: LessonCopy) {
  switch (code) {
    case "LESSON_NODE_UNAVAILABLE":
      return copy.nodeUnavailable
    case "LESSON_GENERATING":
      return copy.generating
    case "LESSON_REGENERATION_REASON_INVALID":
      return copy.regenerationReasonInvalid
    case "LESSON_NOT_READY":
      return copy.notReady
    case "LESSON_REGENERATION_PREPARE_FAILED":
      return copy.regenerationPrepareFailed
    case "LESSON_DATA_INVALID":
      return copy.dataInvalid
    case "LESSON_FALLBACK_APPLIED":
      return copy.fallbackApplied
    case "AI_USER_DAILY_REQUEST_LIMIT":
      return copy.aiRateLimit
    case "AI_TIMEOUT":
      return copy.aiTimeout
    case "AI_INVALID_OUTPUT":
      return copy.aiOutputInvalid
    case "AI_DISABLED":
      return copy.aiDisabled
    case "LESSON_GENERATION_FAILED":
      return copy.generationFailed
    case "LESSON_REGENERATION_CONFIRMATION_REQUIRED":
      return copy.updateDescription
  }
}

export function LessonWorkspace({
  projectId,
  nodeId,
  nodeTitle,
  locale,
}: {
  projectId: string
  nodeId: string
  nodeTitle: string
  locale: Locale
}) {
  const copy = getLearnerMessages(locale).lesson
  const [result, setResult] = useState<LessonActionResult | null>(null)
  const [reason, setReason] = useState<(typeof reasons)[number]["value"]>("unclear")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const load = useCallback(
    () =>
      startTransition(async () => {
        const next = await ensureLessonAction(projectId, nodeId)
        setResult(next)
        if (next.status === "error") toast.error(getLessonActionMessage(next.code, copy))
        else if (next.status === "ready" && next.code)
          toast.success(getLessonActionMessage(next.code, copy))
      }),
    [copy, projectId, nodeId],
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
      if (next.status === "ready") toast.success(copy.updated)
      else if (next.status === "error") toast.error(getLessonActionMessage(next.code, copy))
    })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" className="-ml-3">
          <Link href={`/projects/${projectId}/roadmap`}>
            <ArrowLeft className="size-4" aria-hidden="true" />{copy.back}
          </Link>
        </Button>
        <span className="text-sm text-muted-foreground">{copy.current}: {nodeTitle}</span>
      </div>

      {!result || result.status === "generating" ? (
        <MentorGenerationState operation="lesson" />
      ) : result.status === "error" ? (
        <LessonError copy={copy} onRetry={load} pending={pending} />
      ) : lesson ? (
        <LessonContent
          lesson={lesson}
          projectId={projectId}
          nodeId={nodeId}
          locale={locale}
          copy={copy}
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
  locale,
  copy,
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
  locale: Locale
  copy: LessonCopy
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
          <span className="text-sm text-muted-foreground">{copy.lesson}</span>
          <Sheet open={tocOpen} onOpenChange={setTocOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="sm" className="lg:hidden">
                <List aria-hidden="true" /> {copy.contents}
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>{copy.inThisLesson}</SheetTitle>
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
            <span>{copy.opened}</span>
            <span>{copy.nextPractice}</span>
          </div>
          <Progress value={50} aria-label={copy.progress} />
        </div>
      </header>

      <section className="mx-auto max-w-[50rem] border-l-2 border-primary bg-muted/40 px-5 py-4">
        <h2 className="font-medium">{copy.goal}</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {copy.goalDescription}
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
        aria-label={copy.contents}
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
              <h2 className="text-xl font-semibold">{copy.examples}</h2>
              {lesson.examples.map((example) => (
                <article key={example.title} className="border-l-2 border-border pl-5">
                  <h3 className="text-base font-medium">{example.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{example.description}</p>
                  {example.code ? (
                    <div className="mt-3">
                      <CodeBlock code={example.code} copy={copy} />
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
              <h2 className="font-medium">{copy.mistakes}</h2>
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
              <h2 className="font-medium">{copy.selfCheck}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {copy.selfCheckDescription}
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
            <h2 className="font-medium">{copy.summary}</h2>
            <div className="mt-3">
              <p className="text-base leading-7 text-muted-foreground">{lesson.summary}</p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild>
                <a href="#practice-title">{copy.goPractice}</a>
              </Button>
              <Button asChild variant="ghost">
                <Link href={`/projects/${projectId}/roadmap`}>{copy.route}</Link>
              </Button>
            </div>
          </section>

          <PracticePanel projectId={projectId} nodeId={nodeId} locale={locale} />
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-6 border-l border-border pl-4">
            <p className="text-sm font-medium">{copy.inThisLesson}</p>
            <div className="mt-3">{contents}</div>
          </div>
        </aside>
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="ghost" disabled={pending} onClick={onRegenerate}>
            <RefreshCw className="size-4" aria-hidden="true" />
            {copy.update}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{copy.updateTitle}</DialogTitle>
            <DialogDescription>
              {copy.updateDescription}
            </DialogDescription>
          </DialogHeader>
          <Select value={reason} onValueChange={(value) => setReason(value as typeof reason)}>
            <SelectTrigger aria-label={copy.updateReason}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {reasons.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {copy[item.messageKey]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {copy.cancel}
            </Button>
            <Button onClick={onConfirmed}>{copy.newVersion}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function CodeBlock({ code, copy }: { code: string; copy: LessonCopy }) {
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
        aria-label={copy.copyCode}
        onClick={() =>
          void navigator.clipboard.writeText(code).then(() => toast.success(copy.codeCopied))
        }
      >
        <Clipboard aria-hidden="true" />
      </Button>
    </div>
  )
}

function LessonError({
  copy,
  onRetry,
  pending,
}: {
  copy: LessonCopy
  onRetry: () => void
  pending: boolean
}) {
  return (
    <MentorGenerationErrorState
      title={copy.failed}
      onRetry={onRetry}
      pending={pending}
    />
  )
}
