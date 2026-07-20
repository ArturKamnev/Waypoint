"use client"

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react"
import { CheckCircle2, FileText, RefreshCw, Send } from "lucide-react"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@learn2future/ui/components/ui/tabs"
import { Textarea } from "@learn2future/ui/components/ui/textarea"

import {
  MentorGenerationErrorState,
  MentorGenerationState,
  type MentorGenerationOperation,
} from "@/components/mentor-generation-state"
import type { Locale } from "@/i18n"
import { getLearnerMessages } from "@/i18n/learner"
import {
  retryPracticeEvaluationAction,
} from "../../evaluations/actions"
import type { EvaluationActionCode } from "../../evaluations/evaluation-action.types"
import {
  ensurePracticeTaskAction,
  regeneratePracticeTaskAction,
  savePracticeDraftAction,
  submitPracticeSubmissionAction,
} from "../actions"
import type {
  EvaluationView,
  PracticeActionCode,
  PracticeActionResult,
  PracticeSubmissionView,
  PracticeTaskView,
} from "../practice.types"
import { EvaluationResult } from "./evaluation-result"

export function PracticePanel({ projectId, nodeId, locale }: { projectId: string; nodeId: string; locale: Locale }) {
  const copy = getLearnerMessages(locale).practice
  const [result, setResult] = useState<PracticeActionResult | null>(null)
  const [pending, startTransition] = useTransition()
  const load = useCallback(
    () =>
      startTransition(async () => {
        const next = await ensurePracticeTaskAction(projectId, nodeId)
        setResult(next)
        if (next.status === "ready" && next.code) toast.success(practiceActionMessage(next.code, copy))
      }),
    [nodeId, projectId],
  )

  useEffect(() => {
    load()
  }, [load])

  if (!result || result.status === "generating")
    return <MentorGenerationState operation="practice" />
  if (result.status === "error") {
    return <PracticeError onRetry={load} pending={pending} locale={locale} />
  }
  if (result.status === "ready") {
    return (
      <PracticeContent
        key={`${result.task.id}-${result.submission?.id ?? "new"}-${result.evaluation?.score ?? "pending"}`}
        projectId={projectId}
        nodeId={nodeId}
        initial={result}
        locale={locale}
        onResult={setResult}
      />
    )
  }
  return null
}

function PracticeContent({
  projectId,
  nodeId,
  initial,
  onResult,
  locale,
}: {
  projectId: string
  nodeId: string
  initial: Extract<PracticeActionResult, { status: "ready" }>
  onResult: (result: PracticeActionResult) => void
  locale: Locale
}) {
  const copy = getLearnerMessages(locale).practice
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
  const [generationOperation, setGenerationOperation] = useState<MentorGenerationOperation | null>(
    null,
  )
  const requestInFlight = useRef(false)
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
    if (requestInFlight.current) return
    requestInFlight.current = true
    if (mode === "submitted") setGenerationOperation("evaluation")
    startTransition(async () => {
      try {
        const next =
          mode === "draft"
            ? await savePracticeDraftAction(projectId, nodeId, task.id, input)
            : await submitPracticeSubmissionAction(projectId, nodeId, task.id, input)
        if (next.status === "saved" || next.status === "submitted") {
          setSubmission(next.submission)
          toast.success(practiceActionMessage(next.code, copy))
        } else if (next.status === "ready") {
          onResult(next)
          toast.success(next.evaluation?.status === "passed" ? copy.passed : copy.evaluationReady)
        } else if (next.status === "error") toast.error(practiceActionMessage(next.code, copy))
        else onResult(next)
      } finally {
        requestInFlight.current = false
        setGenerationOperation(null)
      }
    })
  }

  function regenerate() {
    if (requestInFlight.current) return
    requestInFlight.current = true
    setGenerationOperation("practice")
    startTransition(async () => {
      try {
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
          toast.success(copy.taskReady)
        } else if (next.status === "error") toast.error(practiceActionMessage(next.code, copy))
        else onResult(next)
      } finally {
        requestInFlight.current = false
        setGenerationOperation(null)
      }
    })
  }

  function retryEvaluation() {
    if (!submission || requestInFlight.current) return
    requestInFlight.current = true
    setGenerationOperation("review")
    startTransition(async () => {
      try {
        const result = await retryPracticeEvaluationAction(
          projectId,
          nodeId,
          task.id,
          submission.id,
        )
        if (result.status === "error") toast.error(evaluationActionMessage(result.code, copy))
        else onResult(await ensurePracticeTaskAction(projectId, nodeId))
      } finally {
        requestInFlight.current = false
        setGenerationOperation(null)
      }
    })
  }

  if (generationOperation) return <MentorGenerationState operation={generationOperation} />
  if (submission?.status === "evaluating" && !evaluation) {
    return <MentorGenerationState operation="evaluation" />
  }
  if (submission?.status === "evaluation_failed") {
    return (
      <MentorGenerationErrorState
        title={copy.evaluationFailed}
        onRetry={retryEvaluation}
        pending={pending}
      />
    )
  }

  return (
    <section className="space-y-5 border-t pt-8" aria-labelledby="practice-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-primary">{copy.label}</p>
          <h2 id="practice-title" className="mt-1 text-2xl font-semibold tracking-tight">
            {copy.title}
          </h2>
        </div>
        <span className="text-sm text-muted-foreground">
          {copy.attempt} {submission?.attemptNumber ?? 1}
        </span>
      </div>

      {isFinal && !evaluation ? (
        <Alert aria-live="polite">
          <CheckCircle2 className="size-4" />
          <AlertTitle>
            {submission?.status === "evaluating" ? copy.checking : copy.submitted}
          </AlertTitle>
          <AlertDescription>
            {submission?.status === "evaluating"
              ? copy.pendingResult
              : copy.pending}
          </AlertDescription>
        </Alert>
      ) : null}

      {evaluation ? <EvaluationResult evaluation={evaluation} task={task} locale={locale} /> : null}

      <Tabs defaultValue="task" className="space-y-4">
        <TabsList aria-label={copy.sections}>
          <TabsTrigger value="task">{copy.task}</TabsTrigger>
          <TabsTrigger value="rubric">{copy.rubric}</TabsTrigger>
        </TabsList>
        <TabsContent value="task" className="space-y-4">
          <Card>
            <CardHeader>
              <p className="text-sm text-muted-foreground">
                {taskTypeLabel(task.taskType, copy)} · {difficultyLabel(task.difficulty, copy)}
              </p>
              <CardTitle>{task.title}</CardTitle>
              <CardDescription>{task.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="font-medium">{copy.requirements}</h3>
                <p className="mt-2 whitespace-pre-wrap text-base leading-7 text-muted-foreground">
                  {task.instructions}
                </p>
              </div>
              <div>
                <h3 className="font-medium">{copy.deliverable}</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
                  {task.requirements.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              {task.starterContent ? (
                <pre className="max-w-full overflow-x-auto rounded-lg border bg-muted/60 p-4 text-sm leading-6">
                  <code className="whitespace-pre">{task.starterContent}</code>
                </pre>
              ) : null}
              {task.examples.length > 0 ? (
                <div>
                  <h3 className="font-medium">{copy.hints}</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
                    {task.examples.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {!isFinal ? (
            <Form {...form}>
              <form className="space-y-4" onSubmit={(event) => event.preventDefault()}>
                <Card className="border-t border-border/70">
                  <CardHeader>
                    <CardTitle className="text-lg">{copy.answer}</CardTitle>
                    <CardDescription>{copy.draftDescription}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <RadioGroup
                      value={submissionType}
                      onValueChange={setSubmissionType}
                      className="flex flex-wrap gap-3"
                      aria-label={copy.answerFormat}
                    >
                      {task.submissionTypes.map((type) => (
                        <label
                          key={type}
                          className="flex items-center gap-2 rounded-md px-1 py-2 text-sm"
                        >
                          <RadioGroupItem value={type} id={`submission-${type}`} />
                          {submissionTypeLabel(type, copy)}
                        </label>
                      ))}
                    </RadioGroup>
                    {submissionType === "text" || submissionType === "text_with_code" ? (
                      <Textarea
                        value={textContent}
                        onChange={(event) => setTextContent(event.target.value)}
                        maxLength={12000}
                        rows={8}
                        placeholder={copy.answerPlaceholder}
                        aria-label={copy.textAnswer}
                      />
                    ) : null}
                    {submissionType === "code" || submissionType === "text_with_code" ? (
                      <Textarea
                        value={codeContent}
                        onChange={(event) => setCodeContent(event.target.value)}
                        maxLength={24000}
                        rows={10}
                        className="font-mono text-sm"
                        placeholder={copy.codePlaceholder}
                        aria-label={copy.codeAnswer}
                      />
                    ) : null}
                    {submissionType === "structured_answers" ||
                    submissionType === "multiple_choice" ? (
                      <Textarea
                        value={structuredText}
                        onChange={(event) => setStructuredText(event.target.value)}
                        rows={6}
                        placeholder={copy.structuredPlaceholder}
                        aria-label={copy.structuredAnswer}
                      />
                    ) : null}
                    {submissionType === "link" ? (
                      <Input
                        type="url"
                        value={externalLink}
                        onChange={(event) => setExternalLink(event.target.value)}
                        placeholder="https://…"
                        aria-label={copy.linkAnswer}
                      />
                    ) : null}
                    {submissionType === "file" ? (
                      <Alert>
                        <FileText className="size-4" />
                        <AlertTitle>{copy.filesLater}</AlertTitle>
                        <AlertDescription>
                          {copy.filesLaterDescription}
                        </AlertDescription>
                      </Alert>
                    ) : null}
                    <label className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(value) => setChecked(value === true)}
                      />
                      {copy.confirm}
                    </label>
                    <div className="flex flex-wrap gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={pending}
                        onClick={() => save("draft")}
                      >
                        {copy.saveDraft}
                      </Button>
                      <Button
                        type="button"
                        disabled={pending || !checked || submissionType === "file"}
                        onClick={() => save("submitted")}
                      >
                        <Send className="size-4" aria-hidden="true" />
                        {copy.submit}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </form>
            </Form>
          ) : null}
        </TabsContent>
        <TabsContent value="rubric">
          <Card>
            <CardHeader>
              <CardTitle>{copy.checkingRules}</CardTitle>
              <CardDescription>
                {copy.threshold} {task.passingScore}%. {copy.requiredCriteria}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {task.rubric.criteria.map((criterion) => (
                <div
                  key={criterion.id}
                  className="border-b border-border/70 py-4 first:pt-0 last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-medium">{criterion.name}</h3>
                    <span className="text-sm text-muted-foreground">
                      {copy.criterionWeight}: {criterion.weight}%
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {criterion.description}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {criterion.required ? copy.criterionRequired : copy.criterionOptional}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {!isFinal ? (
        <Button variant="ghost" disabled={pending} onClick={() => setDialogOpen(true)}>
          <RefreshCw className="size-4" aria-hidden="true" />
          {copy.newTask}
        </Button>
      ) : null}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{copy.newTaskTitle}</DialogTitle>
            <DialogDescription>
              {copy.newTaskDescription}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {copy.cancel}
            </Button>
            <Button disabled={pending} onClick={regenerate}>
              {copy.newTask}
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

function evaluationActionMessage(
  code: EvaluationActionCode,
  copy: ReturnType<typeof getLearnerMessages>["practice"],
) {
  switch (code) {
    case "EVALUATION_UNAVAILABLE":
      return copy.evaluationUnavailable
    case "EVALUATION_ALREADY_READY":
      return copy.evaluationAlreadyReady
    case "EVALUATION_START_FAILED":
      return copy.evaluationStartFailed
    case "EVALUATION_IN_PROGRESS":
      return copy.evaluationInProgress
    case "EVALUATION_PASSED":
      return copy.evaluationPassed
    case "EVALUATION_COMPLETED":
      return copy.evaluationCompleted
    case "EVALUATION_FAILED":
      return copy.evaluationRetryLater
  }
}

function practiceActionMessage(
  code: PracticeActionCode,
  copy: ReturnType<typeof getLearnerMessages>["practice"],
) {
  switch (code) {
    case "PRACTICE_UNAVAILABLE": return copy.practiceUnavailable
    case "PRACTICE_GENERATING": return copy.practiceGenerating
    case "PRACTICE_NOT_READY": return copy.practiceNotReady
    case "PRACTICE_REGENERATION_CONFIRMATION_REQUIRED": return copy.newTaskDescription
    case "PRACTICE_REGENERATION_PREPARE_FAILED": return copy.practicePrepareFailed
    case "PRACTICE_DATA_INVALID": return copy.practiceDataInvalid
    case "PRACTICE_FALLBACK_APPLIED": return copy.fallbackApplied
    case "PRACTICE_SUBMISSION_INVALID": return copy.submissionInvalid
    case "PRACTICE_SUBMISSION_TYPE_UNSUPPORTED": return copy.submissionUnsupported
    case "PRACTICE_SUBMISSION_REQUIRED": return copy.submissionRequired
    case "PRACTICE_SUBMISSION_ALREADY_SENT": return copy.submissionAlreadySent
    case "PRACTICE_SUBMISSION_AWAITING_EVALUATION": return copy.submissionAwaitingEvaluation
    case "PRACTICE_SUBMISSION_SAVE_FAILED": return copy.submissionSaveFailed
    case "PRACTICE_DRAFT_SAVED": return copy.draftSaved
    case "PRACTICE_SUBMISSION_SAVED": return copy.submissionSaved
    case "AI_USER_DAILY_REQUEST_LIMIT": return copy.aiRateLimit
    case "AI_TIMEOUT": return copy.aiTimeout
    case "AI_INVALID_OUTPUT": return copy.aiInvalidOutput
    case "AI_DISABLED": return copy.aiDisabled
    case "PRACTICE_GENERATION_FAILED": return copy.generationFailed
  }
}

function submissionTypeLabel(
  type: string,
  copy: ReturnType<typeof getLearnerMessages>["practice"],
) {
  const labels: Record<string, string> = {
    text: copy.textAnswer,
    code: copy.codeAnswer,
    structured_answers: copy.structuredAnswer,
    multiple_choice: copy.multipleChoiceAnswer,
    file: copy.fileAnswer,
    link: copy.linkAnswer,
    text_with_code: copy.textWithCodeAnswer,
  }
  return labels[type] ?? copy.genericAnswer
}

function taskTypeLabel(type: string, copy: ReturnType<typeof getLearnerMessages>["practice"]) {
  const labels: Record<string, string> = {
    coding: copy.taskTypeCoding,
    analysis: copy.taskTypeAnalysis,
    quiz: copy.taskTypeQuiz,
    project: copy.taskTypeProject,
    writing: copy.taskTypeWriting,
    short_answer: copy.taskTypeShortAnswer,
    long_answer: copy.taskTypeLongAnswer,
    multiple_choice: copy.taskTypeMultipleChoice,
    classification: copy.taskTypeClassification,
    case_analysis: copy.taskTypeCaseAnalysis,
    code_solution: copy.taskTypeCodeSolution,
    code_review: copy.taskTypeCodeReview,
    debugging: copy.taskTypeDebugging,
    step_by_step_solution: copy.taskTypeStepByStep,
    project_submission: copy.taskTypeProjectSubmission,
    reflection: copy.taskTypeReflection,
  }
  return labels[type] ?? copy.genericTask
}

function difficultyLabel(
  difficulty: string,
  copy: ReturnType<typeof getLearnerMessages>["practice"],
) {
  const labels: Record<string, string> = {
    beginner: copy.difficultyBeginner,
    intermediate: copy.difficultyIntermediate,
    advanced: copy.difficultyAdvanced,
  }
  return labels[difficulty] ?? copy.genericTopic
}

function PracticeError({ onRetry, pending, locale }: { onRetry: () => void; pending: boolean; locale: Locale }) {
  const copy = getLearnerMessages(locale).practice
  return (
    <MentorGenerationErrorState
      title={copy.failed}
      onRetry={onRetry}
      pending={pending}
    />
  )
}
