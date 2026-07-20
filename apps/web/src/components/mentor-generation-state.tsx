"use client"

import { useEffect, useState } from "react"
import { Info, LoaderCircle } from "lucide-react"

import { Button } from "@learn2future/ui/components/ui/button"
import { cn } from "@learn2future/ui/lib/utils"
import { useDocumentMessages } from "@/features/presentation/components/use-document-locale"

export type MentorGenerationOperation =
  | "goal"
  | "interview"
  | "profile"
  | "roadmap"
  | "lesson"
  | "practice"
  | "evaluation"
  | "review"
  | "hint"

type MentorMessageKey = keyof ReturnType<typeof useDocumentMessages>["mentor"]

const generationCopy: Record<MentorGenerationOperation, { title: MentorMessageKey; description: MentorMessageKey }> = {
  goal: { title: "generationGoalTitle", description: "generationGoalDescription" },
  interview: { title: "generationInterviewTitle", description: "generationInterviewDescription" },
  profile: { title: "generationProfileTitle", description: "generationProfileDescription" },
  roadmap: { title: "generationRoadmapTitle", description: "generationRoadmapDescription" },
  lesson: { title: "generationLessonTitle", description: "generationLessonDescription" },
  practice: { title: "generationPracticeTitle", description: "generationPracticeDescription" },
  evaluation: { title: "generationEvaluationTitle", description: "generationEvaluationDescription" },
  review: { title: "generationReviewTitle", description: "generationReviewDescription" },
  hint: { title: "generationHintTitle", description: "generationHintDescription" },
}

export function AiDisclaimer({ className }: { className?: string }) {
  const { mentor } = useDocumentMessages()

  return (
    <p className={cn("flex min-h-6 items-center gap-1.5 text-sm leading-6 text-muted-foreground", className)}>
      <Info className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{mentor.aiDisclaimer}</span>
    </p>
  )
}

export function AiLoadingState({
  title,
  description,
  compact = false,
  className,
}: {
  title: string
  description: string
  compact?: boolean
  className?: string
}) {
  return (
    <section
      className={cn(compact ? "max-w-2xl py-5" : "max-w-2xl py-8 sm:py-10", className)}
      aria-live="polite"
      aria-busy="true"
    >
      <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      <h2 className="mt-4 text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-xl leading-7 text-muted-foreground">{description}</p>
      <AiDisclaimer className="mt-4" />
    </section>
  )
}

export function MentorGenerationState({
  operation,
  className,
}: {
  operation: MentorGenerationOperation
  className?: string
}) {
  const [takingLonger, setTakingLonger] = useState(false)
  const { mentor } = useDocumentMessages()
  const copy = generationCopy[operation]

  useEffect(() => {
    const timeout = window.setTimeout(() => setTakingLonger(true), 18_000)
    return () => window.clearTimeout(timeout)
  }, [operation])

  return (
    <section
      className={cn("max-w-2xl py-8 sm:py-10", className)}
      aria-live="polite"
      aria-busy="true"
      aria-labelledby={`mentor-generation-${operation}`}
      data-generation-operation={operation}
    >
      <div className="mb-6 flex h-6 items-center gap-1.5" aria-hidden="true">
        <span className="size-2 rounded-full bg-primary" />
        <span className="h-px w-6 bg-border" />
        <span className="mentor-route-dot size-2 rounded-full bg-primary/45" />
        <span className="h-px w-6 bg-border" />
        <span className="mentor-route-dot size-2 rounded-full bg-primary/30 [animation-delay:360ms]" />
      </div>
      <h1 id={`mentor-generation-${operation}`} className="text-2xl font-semibold tracking-tight">
        {mentor[copy.title]}
      </h1>
      <p className="mt-3 max-w-xl leading-7 text-muted-foreground">{mentor[copy.description]}</p>
      <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
        {takingLonger ? mentor.generationTakingLonger : mentor.generationWaiting}
      </p>
      <AiDisclaimer className="mt-4" />
    </section>
  )
}

export function MentorGenerationErrorState({
  title,
  onRetry,
  pending = false,
}: {
  title: string
  onRetry: () => void
  pending?: boolean
}) {
  const { mentor } = useDocumentMessages()

  return (
    <section className="max-w-2xl border-l-2 border-destructive px-5 py-4" aria-live="polite">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 leading-7 text-muted-foreground">{mentor.generationErrorDescription}</p>
      <Button className="mt-5" variant="outline" disabled={pending} onClick={onRetry}>
        {mentor.retry}
      </Button>
    </section>
  )
}

export { generationCopy }
