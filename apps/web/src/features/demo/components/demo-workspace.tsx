"use client"

import Link from "next/link"
import {
  Check,
  CheckCircle2,
  Circle,
  CircleDot,
  LockKeyhole,
  Route,
  Sparkles,
  UserRound,
} from "lucide-react"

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
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@learn2future/ui/components/ui/dialog"
import { Progress } from "@learn2future/ui/components/ui/progress"
import { Separator } from "@learn2future/ui/components/ui/separator"

import type { DemoFixture } from "../data"

export function DemoWorkspace({ fixture }: { fixture: DemoFixture }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-6 lg:h-fit" aria-label={fixture.navigationLabel}>
        <nav className="rounded-xl border bg-card p-2">
          {fixture.navigation.map((item, index) => (
            <a
              key={item.id}
              href={`#demo-${item.id}`}
              className="flex min-h-10 items-center gap-3 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-current={index === 0 ? "page" : undefined}
            >
              <DemoNavIcon index={index} />
              {item.label}
            </a>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 space-y-8">
        <section
          id="demo-overview"
          className="scroll-mt-6 space-y-5"
          aria-labelledby="demo-project-title"
        >
          <div className="rounded-xl border border-primary/25 bg-primary/[0.045] px-4 py-3 sm:flex sm:items-center sm:justify-between sm:gap-4">
            <div className="flex gap-3">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium">{fixture.banner.label}</p>
                <p className="mt-0.5 text-sm leading-6 text-muted-foreground">
                  {fixture.banner.text}
                </p>
              </div>
            </div>
            <AccountDialog
              fixture={fixture}
              trigger={fixture.banner.action}
              className="mt-3 shrink-0 sm:mt-0"
            />
          </div>

          <Card>
            <CardHeader className="gap-3 border-b">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge variant="secondary" className="w-fit">
                  {fixture.project.eyebrow}
                </Badge>
                <span className="text-sm font-medium text-muted-foreground">
                  {fixture.project.progress}
                </span>
              </div>
              <h1
                id="demo-project-title"
                className="text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                {fixture.project.title}
              </h1>
            </CardHeader>
            <CardContent className="grid gap-6 pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,0.7fr)]">
              <div>
                <h2 className="text-sm font-medium">{fixture.project.goalLabel}</h2>
                <p className="mt-2 text-pretty leading-7 text-muted-foreground">
                  {fixture.project.goal}
                </p>
              </div>
              <div className="rounded-lg bg-muted/45 p-4">
                <h2 className="flex items-center gap-2 text-sm font-medium">
                  <UserRound className="size-4" aria-hidden="true" />
                  {fixture.project.learnerLabel}
                </h2>
                <dl className="mt-3 space-y-3">
                  {fixture.project.learner.map((item) => (
                    <div key={item.label}>
                      <dt className="text-xs font-medium text-muted-foreground">{item.label}</dt>
                      <dd className="mt-0.5 text-sm leading-6">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </CardContent>
          </Card>
        </section>

        <section id="demo-path" className="scroll-mt-6" aria-labelledby="demo-path-title">
          <SectionHeading
            id="demo-path-title"
            title={fixture.roadmap.title}
            description={fixture.roadmap.description}
          />
          <Card className="mt-4">
            <CardContent className="divide-y p-0">
              {fixture.roadmap.nodes.map((node) => (
                <RoadmapNode key={node.number} node={node} />
              ))}
            </CardContent>
          </Card>
        </section>

        <section id="demo-lesson" className="scroll-mt-6" aria-labelledby="demo-lesson-title">
          <SectionHeading
            id="demo-lesson-title"
            eyebrow={fixture.lesson.eyebrow}
            title={fixture.lesson.title}
            description={fixture.lesson.introduction}
          />
          <Card className="mt-4">
            <CardContent className="space-y-7 pt-6">
              <div>
                <h3 className="font-medium">{fixture.lesson.objectivesTitle}</h3>
                <ul className="mt-3 space-y-2">
                  {fixture.lesson.objectives.map((objective) => (
                    <li
                      key={objective}
                      className="flex gap-3 text-sm leading-6 text-muted-foreground"
                    >
                      <CheckCircle2
                        className="mt-1 size-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      {objective}
                    </li>
                  ))}
                </ul>
              </div>
              {fixture.lesson.sections.map((section) => (
                <article key={section.title} className="space-y-2">
                  <h3 className="text-lg font-semibold">{section.title}</h3>
                  <p className="leading-7 text-muted-foreground">{section.content}</p>
                </article>
              ))}
              <div className="border-l-2 border-primary px-4 py-1">
                <h3 className="font-medium">{fixture.lesson.exampleTitle}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {fixture.lesson.exampleDescription}
                </p>
                <pre className="mt-4 max-w-full overflow-x-auto rounded-lg border bg-muted/55 p-4 text-sm leading-6">
                  <code>{fixture.lesson.code}</code>
                </pre>
              </div>
              <div className="rounded-lg bg-muted/45 p-4">
                <h3 className="font-medium">{fixture.lesson.checkTitle}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {fixture.lesson.check}
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        <section id="demo-practice" className="scroll-mt-6" aria-labelledby="demo-practice-title">
          <SectionHeading
            id="demo-practice-title"
            eyebrow={fixture.practice.eyebrow}
            title={fixture.practice.title}
            description={fixture.practice.instruction}
          />
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <Card>
              <CardContent className="pt-6">
                <h3 className="font-medium">{fixture.practice.requirementsTitle}</h3>
                <ul className="mt-3 space-y-2">
                  {fixture.practice.requirements.map((requirement) => (
                    <li
                      key={requirement}
                      className="flex gap-3 text-sm leading-6 text-muted-foreground"
                    >
                      <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                      {requirement}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-medium">{fixture.practice.answerTitle}</h3>
                  <Badge variant="secondary">{fixture.practice.submitted}</Badge>
                </div>
                <pre className="mt-4 max-w-full overflow-x-auto rounded-lg border bg-muted/55 p-4 text-sm leading-6">
                  <code>{fixture.practice.answer}</code>
                </pre>
              </CardContent>
            </Card>
          </div>
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-lg">{fixture.practice.rubricTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {fixture.practice.rubric.map((criterion, index) => (
                <div key={criterion.label}>
                  {index > 0 ? <Separator className="mb-4" /> : null}
                  <div className="flex flex-wrap justify-between gap-2">
                    <h3 className="font-medium">{criterion.label}</h3>
                    <span className="text-sm font-medium tabular-nums">{criterion.score}</span>
                  </div>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{criterion.detail}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>

        <section
          id="demo-evaluation"
          className="scroll-mt-6"
          aria-labelledby="demo-evaluation-title"
        >
          <SectionHeading
            id="demo-evaluation-title"
            eyebrow={fixture.evaluation.eyebrow}
            title={fixture.evaluation.title}
          />
          <Card className="mt-4 border-success/35">
            <CardContent className="grid gap-6 pt-6 lg:grid-cols-[11rem_minmax(0,1fr)]">
              <div className="rounded-lg bg-success/10 p-5 text-center">
                <p className="text-3xl font-semibold tabular-nums text-success">
                  {fixture.evaluation.score}
                </p>
                <p className="mt-2 text-sm font-medium text-success">{fixture.evaluation.passed}</p>
              </div>
              <div>
                <h3 className="font-medium">{fixture.evaluation.feedbackTitle}</h3>
                <ul className="mt-3 space-y-2">
                  {fixture.evaluation.feedback.map((item) => (
                    <li key={item} className="text-sm leading-6 text-muted-foreground">
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 border-l-2 border-success bg-success/5 px-4 py-3">
                  <h3 className="font-medium text-success">{fixture.evaluation.unlockTitle}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {fixture.evaluation.unlock}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  )
}

function AccountDialog({
  fixture,
  trigger,
  className,
}: {
  fixture: DemoFixture
  trigger: string
  className?: string
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" size="sm" className={className}>
          {trigger}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{fixture.account.title}</DialogTitle>
          <DialogDescription>{fixture.account.description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              {fixture.account.cancel}
            </Button>
          </DialogClose>
          <Button asChild>
            <Link href="/auth?mode=register">{fixture.account.action}</Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SectionHeading({
  id,
  eyebrow,
  title,
  description,
}: {
  id: string
  eyebrow?: string
  title: string
  description?: string
}) {
  return (
    <div className="space-y-2">
      {eyebrow ? <p className="text-sm font-medium text-primary">{eyebrow}</p> : null}
      <h2 className="text-2xl font-semibold tracking-tight" id={id}>
        {title}
      </h2>
      {description ? (
        <p className="max-w-3xl leading-7 text-muted-foreground">{description}</p>
      ) : null}
    </div>
  )
}

function RoadmapNode({ node }: { node: DemoFixture["roadmap"]["nodes"][number] }) {
  const icon =
    node.state === "done" ? (
      <Check className="size-4" aria-hidden="true" />
    ) : node.state === "active" ? (
      <CircleDot className="size-4" aria-hidden="true" />
    ) : node.state === "unlocked" ? (
      <Circle className="size-4" aria-hidden="true" />
    ) : (
      <LockKeyhole className="size-4" aria-hidden="true" />
    )
  const tone =
    node.state === "done"
      ? "border-success bg-success text-primary-foreground"
      : node.state === "active"
        ? "border-primary bg-primary text-primary-foreground"
        : node.state === "unlocked"
          ? "border-primary text-primary"
          : "border-border text-muted-foreground"
  return (
    <article
      className={`flex gap-3 px-4 py-4 sm:px-5 ${node.state === "active" ? "bg-muted/45" : ""}`}
    >
      <span
        className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border ${tone}`}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-medium">{node.title}</h3>
          <span className="text-xs tabular-nums text-muted-foreground">{node.number}</span>
        </div>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{node.description}</p>
      </div>
    </article>
  )
}

function DemoNavIcon({ index }: { index: number }) {
  return index === 1 ? (
    <Route className="size-[18px]" aria-hidden="true" />
  ) : index === 4 ? (
    <CheckCircle2 className="size-[18px]" aria-hidden="true" />
  ) : (
    <Circle className="size-[18px]" aria-hidden="true" />
  )
}
