import { CheckCircle2, CircleAlert } from "lucide-react"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@learn2future/ui/components/ui/accordion"
import { Alert, AlertDescription, AlertTitle } from "@learn2future/ui/components/ui/alert"
import { Badge } from "@learn2future/ui/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@learn2future/ui/components/ui/card"
import { Progress } from "@learn2future/ui/components/ui/progress"

import type { EvaluationView, PracticeTaskView } from "../practice.types"

export function EvaluationResult({
  evaluation,
  task,
}: {
  evaluation: EvaluationView
  task: PracticeTaskView
}) {
  const passed = evaluation.status === "passed"
  return (
    <Card className="border-primary/30" aria-live="polite">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            {passed ? (
              <CheckCircle2 className="size-5 text-primary" />
            ) : (
              <CircleAlert className="size-5" />
            )}
            Результат проверки
          </CardTitle>
          <Badge variant={passed ? "default" : "secondary"}>
            {passed ? "Пройдено" : "Нужна доработка"}
          </Badge>
        </div>
        <Progress value={evaluation.score} aria-label={`Оценка ${evaluation.score} из 100`} />
        <p className="text-sm text-muted-foreground">
          {evaluation.score}/100 · проходной балл {task.passingScore}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <p>{evaluation.feedback.feedback}</p>
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="criteria">
            <AccordionTrigger>Критерии</AccordionTrigger>
            <AccordionContent className="space-y-2">
              {evaluation.feedback.criteriaResults.map((criterion) => (
                <div key={criterion.criterionId} className="rounded-md border p-3">
                  <div className="flex justify-between gap-3">
                    <span>{criterion.passed ? "Пройден" : "Не пройден"}</span>
                    <span>
                      {criterion.score}/{criterion.maxScore}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{criterion.feedback}</p>
                </div>
              ))}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        {evaluation.feedback.strengths.length > 0 && (
          <ResultList title="Сильные стороны" values={evaluation.feedback.strengths} />
        )}
        {evaluation.feedback.mistakes.length > 0 && (
          <ResultList title="Что исправить" values={evaluation.feedback.mistakes} />
        )}
        <Alert>
          <AlertTitle>Следующий шаг</AlertTitle>
          <AlertDescription>
            {evaluation.feedback.nextAction}
            {passed && evaluation.unlockApplied ? " Подходящие следующие темы разблокированы." : ""}
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}
function ResultList({ title, values }: { title: string; values: string[] }) {
  return (
    <div>
      <h3 className="font-medium">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {values.map((value) => (
          <li key={value}>{value}</li>
        ))}
      </ul>
    </div>
  )
}
