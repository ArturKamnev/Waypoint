import { CheckCircle2, CircleAlert } from "lucide-react"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@learn2future/ui/components/ui/accordion"
import { Progress } from "@learn2future/ui/components/ui/progress"
import type { Locale } from "@/i18n"
import { getLearnerMessages } from "@/i18n/learner"

import type { EvaluationView, PracticeTaskView } from "../practice.types"

export function EvaluationResult({
  evaluation,
  task,
  locale,
}: {
  evaluation: EvaluationView
  task: PracticeTaskView
  locale: Locale
}) {
  const copy = getLearnerMessages(locale).practice
  const passed = evaluation.status === "passed"
  return (
    <section className="border-t border-border/70 pt-7" aria-live="polite">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            {passed ? (
              <CheckCircle2 className="size-5 text-success" aria-hidden="true" />
            ) : (
              <CircleAlert className="size-5 text-warning" aria-hidden="true" />
            )}
            {copy.result}
          </h2>
          <span className="text-sm text-muted-foreground">
            {passed ? copy.passed : copy.improve}
          </span>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Ваш результат</span>
            <span className="font-semibold">
              {evaluation.score} из 100 · проходной {task.passingScore}
            </span>
          </div>
          <Progress value={evaluation.score} aria-label={`Оценка ${evaluation.score} из 100`} />
        </div>
      </div>
      <div className="mt-6 space-y-5">
        <p className="leading-7">{evaluation.feedback.feedback}</p>
        {evaluation.feedback.strengths.length > 0 ? (
          <ResultList title="Сильные стороны" values={evaluation.feedback.strengths} />
        ) : null}
        {evaluation.feedback.mistakes.length > 0 ? (
          <ResultList title="Что исправить" values={evaluation.feedback.mistakes} />
        ) : null}
        <Accordion type="single" collapsible className="w-full border-y border-border/70">
          <AccordionItem value="criteria" className="border-none">
            <AccordionTrigger>Результаты по критериям</AccordionTrigger>
            <AccordionContent className="space-y-3 pb-4">
              {evaluation.feedback.criteriaResults.map((criterion) => (
                <div
                  key={criterion.criterionId}
                  className="border-b border-border/70 py-3 last:border-b-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium">
                      {criterion.passed ? "Критерий выполнен" : "Критерий требует доработки"}
                    </span>
                    <span className="text-muted-foreground">
                      {criterion.score}/{criterion.maxScore}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {criterion.feedback}
                  </p>
                </div>
              ))}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        <div className="border-l-2 border-primary bg-muted/40 px-4 py-3">
          <h3 className="font-medium">Следующее действие</h3>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {evaluation.feedback.nextAction}
            {passed && evaluation.unlockApplied ? " Следующие доступные темы уже открыты." : ""}
          </p>
        </div>
      </div>
    </section>
  )
}

function ResultList({ title, values }: { title: string; values: string[] }) {
  return (
    <div>
      <h3 className="font-medium">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
        {values.map((value) => (
          <li key={value}>{value}</li>
        ))}
      </ul>
    </div>
  )
}
