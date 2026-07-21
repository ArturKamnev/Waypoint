"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@learn2future/ui/components/ui/alert"
import { Button } from "@learn2future/ui/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@learn2future/ui/components/ui/card"
import { Checkbox } from "@learn2future/ui/components/ui/checkbox"
import { Form } from "@learn2future/ui/components/ui/form"
import { Input } from "@learn2future/ui/components/ui/input"
import { Progress } from "@learn2future/ui/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@learn2future/ui/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@learn2future/ui/components/ui/select"
import { Textarea } from "@learn2future/ui/components/ui/textarea"

import { MentorGenerationState } from "@/components/mentor-generation-state"
import { generateRoadmapAction } from "@/features/roadmaps/actions"
import { formatDuration, type Locale } from "@/i18n"
import { getLearnerMessages } from "@/i18n/learner"

import { applySuggestedGoalAction, completeProjectInterviewAction, saveProjectInterviewAnswersAction, startProjectInterviewAction } from "../actions"
import type { InterviewAnswers, InterviewQuestion } from "../interview.schemas"
import type { InterviewActionCode, ProjectInterviewView } from "../interview.types"

interface ProjectSetupFlowProps {
  projectId: string
  initialProjectGoal: string
  initialInterview: ProjectInterviewView | null
  locale: Locale
}

interface AnswerFormValues {
  answers: InterviewAnswers
}

type SetupCopy = ReturnType<typeof getLearnerMessages>["setup"]

function getActionMessage(copy: SetupCopy, code: InterviewActionCode) {
  const messages: Record<InterviewActionCode, string> = {
    INTERVIEW_PROJECT_UNAVAILABLE: copy.projectUnavailable,
    INTERVIEW_ANSWER_SAVE_FAILED: copy.answerSaveFailed,
    INTERVIEW_NOT_READY: copy.interviewNotReady,
    INTERVIEW_DATA_INVALID: copy.interviewDataInvalid,
    INTERVIEW_ANSWERS_INVALID: copy.answersInvalid,
    INTERVIEW_GOAL_UPDATE_FAILED: copy.suggestedGoalSaveFailed,
    AI_USER_DAILY_REQUEST_LIMIT: copy.aiRateLimit,
    AI_DISABLED: copy.aiDisabled,
    AI_INVALID_OUTPUT: copy.aiOutputInvalid,
    AI_REQUEST_FAILED: copy.aiRequestFailed,
    INTERVIEW_QUESTIONS_READY: copy.questionsReady,
    INTERVIEW_ANSWERS_SAVED: copy.answersSaved,
    INTERVIEW_PROFILE_READY: copy.profileReady,
    INTERVIEW_FALLBACK_APPLIED: copy.fallbackApplied,
    INTERVIEW_SUGGESTED_GOAL_APPLIED: copy.suggestedGoalApplied,
  }
  return messages[code]
}

export function ProjectSetupFlow({ projectId, initialProjectGoal, initialInterview, locale }: ProjectSetupFlowProps) {
  const copy = getLearnerMessages(locale).setup
  const router = useRouter()
  const [interview, setInterview] = useState(initialInterview)
  const [step, setStep] = useState(0)
  const [pendingAction, setPendingAction] = useState<"starting" | "questions" | "saving" | "completing" | "roadmap" | null>(null)
  const [currentGoal, setCurrentGoal] = useState(initialProjectGoal)
  const [suggestionApplied, setSuggestionApplied] = useState(false)
  const [applyingSuggestion, setApplyingSuggestion] = useState(false)
  const form = useForm<AnswerFormValues>({ defaultValues: { answers: initialInterview?.answers ?? {} } })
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
      toast.error(getActionMessage(copy, result.code))
      return
    }
    applyInterview(result.interview)
    if (result.code === "INTERVIEW_FALLBACK_APPLIED") toast.info(getActionMessage(copy, result.code))
    else toast.success(getActionMessage(copy, result.code))
  }

  async function saveAnswers(nextStep?: number) {
    setPendingAction("saving")
    const result = await saveProjectInterviewAnswersAction(projectId, form.getValues().answers)
    setPendingAction(null)
    if (result.status === "error") {
      toast.error(getActionMessage(copy, result.code))
      return
    }
    applyInterview(result.interview)
    if (nextStep !== undefined) setStep(nextStep)
    toast.success(getActionMessage(copy, result.code))
  }

  async function completeInterview() {
    setPendingAction("roadmap")
    const result = await completeProjectInterviewAction(projectId, form.getValues().answers)
    setPendingAction(null)
    if (result.status === "error") {
      toast.error(getActionMessage(copy, result.code))
      return
    }
    applyInterview(result.interview)
    if (result.code === "INTERVIEW_FALLBACK_APPLIED") toast.info(getActionMessage(copy, result.code))
    else toast.success(getActionMessage(copy, result.code))
    setPendingAction("completing")
    const roadmapResult = await generateRoadmapAction(projectId)
    setPendingAction(null)
    if (roadmapResult.status === "error") toast.error(getLearnerMessages(locale).roadmap.failed)
    router.push(`/projects/${projectId}/roadmap`)
    router.refresh()
  }

  async function applySuggestedGoal() {
    const suggestedGoal = interview?.validatorResult?.normalizedGoal
    if (!suggestedGoal || suggestionApplied) return
    setApplyingSuggestion(true)
    const result = await applySuggestedGoalAction(projectId, currentGoal)
    setApplyingSuggestion(false)
    if (result.status === "error") {
      toast.error(getActionMessage(copy, result.code))
      return
    }
    setCurrentGoal(suggestedGoal)
    setSuggestionApplied(true)
    toast.success(getActionMessage(copy, result.code))
    router.refresh()
  }

  if (pendingAction === "starting") return <MentorGenerationState operation="goal" />
  if (pendingAction === "questions") return <MentorGenerationState operation="interview" />
  if (pendingAction === "completing") return <MentorGenerationState operation="profile" />
  if (pendingAction === "roadmap") return <MentorGenerationState operation="roadmap" />

  if (!interview || interview.status === "pending") {
    return <Card className="max-w-2xl"><CardHeader><CardTitle>{copy.title}</CardTitle><CardDescription>{copy.description}</CardDescription></CardHeader><CardContent><Button onClick={() => void startInterview()} disabled={isWorking}>{isWorking ? copy.studying : copy.start}</Button></CardContent></Card>
  }

  if (interview.status === "failed") {
    const isInvalidGoal = interview.validatorResult?.isValid === false
    return <Card className="max-w-2xl"><CardHeader><CardTitle>{isInvalidGoal ? copy.broadGoalTitle : copy.questionsFailed}</CardTitle><CardDescription>{isInvalidGoal ? copy.broadGoalDescription : copy.failedDescription}</CardDescription></CardHeader><CardContent className="space-y-4"><Alert variant={isInvalidGoal ? "default" : "destructive"}><AlertTitle>{isInvalidGoal ? copy.recommendation : copy.unavailable}</AlertTitle><AlertDescription className="space-y-2"><p>{interview.validatorResult?.clarification ?? copy.failedDescription}</p>{validationWarnings.length > 0 ? <ul className="list-disc space-y-1 pl-4">{validationWarnings.map((warning) => <li key={warning}>{warning}</li>)}</ul> : null}</AlertDescription></Alert>{interview.validatorResult?.normalizedGoal ? <div className="rounded-lg border bg-muted/40 p-4 text-sm"><p className="font-medium">{copy.suggestedGoal}</p><p className="mt-1 text-muted-foreground">{suggestionApplied ? currentGoal : interview.validatorResult.normalizedGoal}</p></div> : null}<div className="flex flex-wrap gap-3">{isInvalidGoal && interview.validatorResult?.normalizedGoal ? <Button variant="outline" onClick={() => void applySuggestedGoal()} disabled={isWorking || applyingSuggestion || suggestionApplied}>{applyingSuggestion ? copy.saving : suggestionApplied ? copy.suggestedGoalApplied : copy.useSuggestedGoal}</Button> : null}<Button onClick={() => void startInterview()} disabled={isWorking || applyingSuggestion}>{isWorking ? copy.retrying : copy.retry}</Button></div></CardContent></Card>
  }

  if (interview.status === "completed" && interview.learningProfile) return <LearningProfileSummary copy={copy} locale={locale} profile={interview.learningProfile} projectId={projectId} />

  if (!currentQuestion) return <Alert variant="destructive" className="max-w-2xl"><AlertTitle>{copy.noQuestions}</AlertTitle><AlertDescription>{copy.noQuestionsDescription}</AlertDescription></Alert>

  return <div className="max-w-2xl space-y-6"><Card><CardHeader className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-2"><CardTitle>{copy.details}</CardTitle><span className="text-sm text-muted-foreground">{copy.question} {step + 1} {copy.of} {questions.length}</span></div><Progress value={progress} aria-label={`${copy.progress}: ${progress}%`} />{interview.validatorResult ? <CardDescription>{interview.validatorResult.normalizedGoal}</CardDescription> : null}</CardHeader><CardContent><Form {...form}><form className="space-y-6" onSubmit={(event) => { event.preventDefault(); if (step === questions.length - 1) void completeInterview(); else void saveAnswers(step + 1) }}><QuestionField copy={copy} form={form} question={currentQuestion} disabled={isWorking} /><div className="flex flex-wrap justify-between gap-3"><Button type="button" variant="outline" disabled={isWorking || step === 0} onClick={() => setStep((current) => Math.max(current - 1, 0))}>{copy.previous}</Button><div className="flex flex-wrap gap-3"><Button type="button" variant="outline" disabled={isWorking} onClick={() => void saveAnswers()}>{pendingAction === "saving" ? copy.saving : copy.save}</Button><Button type="submit" disabled={isWorking}>{step === questions.length - 1 ? copy.complete : copy.next}</Button></div></div></form></Form></CardContent></Card><p className="text-sm text-muted-foreground" aria-live="polite">{copy.answersSavedCount}: {Object.keys(interview.answers).length} {copy.of} {questions.length}</p></div>
}

function QuestionField({ copy, form, question, disabled }: { copy: SetupCopy; form: ReturnType<typeof useForm<AnswerFormValues>>; question: InterviewQuestion; disabled: boolean }) {
  const name = `answers.${question.id}` as const
  const value = form.watch(name)
  const options = question.options ?? []
  return <fieldset className="space-y-4" disabled={disabled}><legend className="text-lg font-medium leading-7">{question.text} {question.required ? <span className="text-destructive">*</span> : null}</legend>{question.type === "text" ? <Textarea value={typeof value === "string" ? value : ""} onChange={(event) => form.setValue(name, event.target.value, { shouldDirty: true })} placeholder={copy.answerPlaceholder} rows={5} /> : null}{question.type === "number" ? <Input type="number" inputMode="numeric" value={typeof value === "string" ? value : ""} onChange={(event) => form.setValue(name, event.target.value, { shouldDirty: true })} placeholder={copy.numberPlaceholder} /> : null}{question.type === "single_choice" ? <RadioGroup value={typeof value === "string" ? value : null} onValueChange={(nextValue) => form.setValue(name, nextValue, { shouldDirty: true })}>{options.map((option) => <label key={option} className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors hover:bg-muted/50"><RadioGroupItem value={option} />{option}</label>)}</RadioGroup> : null}{question.type === "multiple_choice" ? <div className="space-y-3">{options.map((option) => { const selected = Array.isArray(value) ? value : []; const checkboxId = `${question.id}-${option}`; return <label key={option} htmlFor={checkboxId} className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2 text-sm"><Checkbox id={checkboxId} checked={selected.includes(option)} onCheckedChange={(checked) => form.setValue(name, checked ? [...selected, option] : selected.filter((selectedOption) => selectedOption !== option), { shouldDirty: true })} />{option}</label> })}</div> : null}{question.type === "select" ? <Select {...(typeof value === "string" ? { value } : {})} onValueChange={(nextValue) => form.setValue(name, nextValue, { shouldDirty: true })}><SelectTrigger><SelectValue placeholder={copy.selectAnswer} /></SelectTrigger><SelectContent>{options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent></Select> : null}</fieldset>
}

function LearningProfileSummary({ copy, locale, profile, projectId }: { copy: SetupCopy; locale: Locale; profile: NonNullable<ProjectInterviewView["learningProfile"]>; projectId: string }) {
  const directionLabels = { undecided: copy.directionUndecided, python: copy.directionPython, python_backend: copy.directionPythonBackend, web_development: copy.directionWeb } as const
  const levelLabels = { beginner: copy.levelBeginner, foundations: copy.levelFoundations, small_projects: copy.levelSmallProjects } as const
  const formatLabels = { text: copy.formatText, video: copy.formatVideo, interactive: copy.formatInteractive, mixed: copy.formatMixed } as const
  return <Card className="max-w-2xl"><CardHeader><CardTitle>{copy.profileReadyTitle}</CardTitle><CardDescription>{profile.summary}</CardDescription></CardHeader><CardContent className="space-y-5"><dl className="grid gap-4 sm:grid-cols-2"><ProfileItem label={copy.goal} value={profile.goal} /><ProfileItem label={copy.profileDirection} value={directionLabels[profile.direction]} /><ProfileItem label={copy.profileLevel} value={levelLabels[profile.currentLevel]} /><ProfileItem label={copy.weeklyHours} value={formatDuration(profile.weeklyHours * 3600, locale)} /><ProfileItem label={copy.profileFormat} value={formatLabels[profile.preferredFormat]} /><ProfileItem label={copy.profileOutcome} value={profile.targetOutcome} /></dl><ProfileList label={copy.profileKnownTopics} values={profile.knownTopics} /><ProfileList label={copy.profilePrerequisites} values={profile.missingPrerequisites} /><ProfileList label={copy.profileConstraints} values={profile.constraints} /><Button asChild><Link href={`/projects/${projectId}/roadmap`}>{copy.openRoute}</Link></Button></CardContent></Card>
}

function ProfileItem({ label, value }: { label: string; value: string }) { return <div><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div> }
function ProfileList({ label, values }: { label: string; values: string[] }) { if (values.length === 0) return null; return <div><p className="text-sm font-medium">{label}</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{values.map((value) => <li key={value}>{value}</li>)}</ul></div> }
