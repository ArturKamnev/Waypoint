"use client"

import { useEffect, useState } from "react"
import { Info, LoaderCircle } from "lucide-react"

import { Button } from "@learn2future/ui/components/ui/button"
import { cn } from "@learn2future/ui/lib/utils"
import { AI_DISCLAIMER_COPY } from "@/features/presentation/vocabulary"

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

export function AiDisclaimer({ className }: { className?: string }) {
  return (
    <p className={cn("flex min-h-6 items-center gap-1.5 text-sm leading-6 text-muted-foreground", className)}>
      <Info className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{AI_DISCLAIMER_COPY}</span>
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
    <section className={cn(compact ? "max-w-2xl py-5" : "max-w-2xl py-8 sm:py-10", className)} aria-live="polite" aria-busy="true">
      <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      <h2 className="mt-4 text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-xl leading-7 text-muted-foreground">{description}</p>
      <AiDisclaimer className="mt-4" />
    </section>
  )
}

const generationCopy: Record<MentorGenerationOperation, { title: string; description: string }> = {
  goal: {
    title: "Изучаем вашу цель",
    description: "Наставник уточняет направление и готовит следующие вопросы.",
  },
  interview: {
    title: "Подготавливаем следующий вопрос",
    description: "Учитываем ваши предыдущие ответы и уровень подготовки.",
  },
  profile: {
    title: "Собираем ваш учебный профиль",
    description: "Определяем уровень, темп и темы, с которых лучше начать.",
  },
  roadmap: {
    title: "Создаём учебный маршрут",
    description: "Выстраиваем последовательность тем от основ к итоговой практике.",
  },
  lesson: {
    title: "Подготавливаем урок",
    description: "Собираем объяснения, примеры и основные ошибки по текущей теме.",
  },
  practice: {
    title: "Подбираем практическое задание",
    description: "Формируем условие и понятные критерии проверки.",
  },
  evaluation: {
    title: "Проверяем ваш ответ",
    description: "Сопоставляем результат с критериями задания и готовим рекомендации.",
  },
  review: {
    title: "Уточняем результат",
    description: "Повторно проверяем пограничные критерии, чтобы оценка была справедливой.",
  },
  hint: {
    title: "Подготавливаем подсказку",
    description: "Наставник ищет следующий полезный шаг, не раскрывая готовый ответ.",
  },
}

export function MentorGenerationState({
  operation,
  className,
}: {
  operation: MentorGenerationOperation
  className?: string
}) {
  const [takingLonger, setTakingLonger] = useState(false)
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
        {copy.title}
      </h1>
      <p className="mt-3 max-w-xl leading-7 text-muted-foreground">{copy.description}</p>
      <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
        {takingLonger
          ? "Это занимает немного больше времени, чем обычно. Продолжаем подготовку — страницу можно не обновлять."
          : "Можно оставить эту страницу открытой — ваши данные уже сохранены."}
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
  return (
    <section className="max-w-2xl border-l-2 border-destructive px-5 py-4" aria-live="polite">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 leading-7 text-muted-foreground">
        Ваши данные сохранены. Наставник сможет продолжить с этого места.
      </p>
      <Button className="mt-5" variant="outline" disabled={pending} onClick={onRetry}>
        Повторить попытку
      </Button>
    </section>
  )
}

export { generationCopy }
