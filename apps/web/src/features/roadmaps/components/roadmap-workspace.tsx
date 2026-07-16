"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import type { ReactNode } from "react"
import { useMemo, useState, useTransition } from "react"
import { ReactFlow, type Edge, type Node } from "@xyflow/react"
import { Check, CheckCircle2, Clock3, MoreHorizontal, Network, RefreshCw } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@learn2future/ui/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@learn2future/ui/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@learn2future/ui/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@learn2future/ui/components/ui/dropdown-menu"
import { Skeleton } from "@learn2future/ui/components/ui/skeleton"

import { acceptRoadmapAction, generateRoadmapAction } from "../actions"
import type { RoadmapNodeView, RoadmapView } from "../roadmap.types"

export function RoadmapWorkspace({
  projectId,
  projectTitle,
  initialRoadmap,
  profileReady,
}: {
  projectId: string
  projectTitle: string
  initialRoadmap: RoadmapView | null
  profileReady: boolean
}) {
  const router = useRouter()
  const [confirmGenerate, setConfirmGenerate] = useState(false)
  const [confirmAccept, setConfirmAccept] = useState(false)
  const [flowOpen, setFlowOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const roadmap = initialRoadmap
  const editable = roadmap?.status === "draft" || roadmap?.status === "review"
  const orderedNodes = useMemo(
    () => [...(roadmap?.nodes ?? [])].sort((a, b) => a.orderIndex - b.orderIndex),
    [roadmap?.nodes],
  )
  const passedCount = orderedNodes.filter((node) => node.status === "passed").length
  const currentNode = orderedNodes.find(
    (node) => node.status === "in_progress" || node.status === "available",
  )
  const progress = orderedNodes.length ? Math.round((passedCount / orderedNodes.length) * 100) : 0
  const remainingMinutes = orderedNodes
    .filter((node) => node.status !== "passed")
    .reduce((sum, node) => sum + node.estimatedMinutes, 0)

  const flowNodes = useMemo<Node[]>(
    () =>
      orderedNodes.map((node) => ({
        id: node.id,
        position: { x: node.positionX, y: node.positionY },
        data: { label: `${String(node.orderIndex + 1).padStart(2, "0")} ${node.title}` },
        style: {
          border: "1px solid var(--border)",
          borderRadius: "10px",
          boxShadow: "none",
          background: "var(--card)",
          color: "var(--foreground)",
          fontSize: "13px",
        },
      })),
    [orderedNodes],
  )
  const flowEdges = useMemo<Edge[]>(
    () =>
      (roadmap?.edges ?? []).map((edge) => ({
        id: edge.id,
        source: edge.sourceNodeId,
        target: edge.targetNodeId,
        animated: false,
        style: { stroke: "var(--border)", strokeWidth: edge.type === "required" ? 1.5 : 1 },
      })),
    [roadmap?.edges],
  )

  function generate(confirmed = false) {
    startTransition(async () => {
      const result = await generateRoadmapAction(projectId, confirmed)
      if (result.status === "confirmation_required") return setConfirmGenerate(true)
      if (result.status === "error") toast.error("Не удалось подготовить учебный маршрут.")
      else {
        if (result.message) toast.success(result.message)
        router.refresh()
      }
    })
  }

  function accept() {
    if (!roadmap) return
    startTransition(async () => {
      const result = await acceptRoadmapAction(projectId, roadmap.id)
      if (result.status === "error") toast.error("Не удалось подтвердить учебный маршрут.")
      else {
        if (result.message) toast.success(result.message)
        router.refresh()
      }
    })
  }

  if (!profileReady) {
    return (
      <EmptyState
        title="Сначала уточните цель обучения"
        description="Ответьте на несколько вопросов — затем Наставник подготовит последовательный план."
        action={
          <Button asChild>
            <Link href={`/projects/${projectId}/setup`}>Продолжить настройку</Link>
          </Button>
        }
      />
    )
  }
  if (!roadmap)
    return (
      <EmptyState
        title="Учебный маршрут ещё не создан"
        description="Наставник учтёт цель, уровень и доступное время. Темы будут появляться по мере обучения."
        action={
          <Button onClick={() => generate()} disabled={pending}>
            {pending ? "Подготавливаем маршрут…" : "Подготовить учебный маршрут"}
          </Button>
        }
      />
    )
  if (roadmap.generationState === "generating") return <RoadmapLoading />
  if (roadmap.generationState === "error")
    return (
      <EmptyState
        title="Не удалось подготовить учебный маршрут"
        description="Ваши данные сохранены. Попробуйте подготовить маршрут ещё раз."
        action={
          <Button onClick={() => generate()} disabled={pending}>
            Повторить попытку
          </Button>
        }
      />
    )

  return (
    <div className="mx-auto max-w-5xl space-y-9 pb-12">
      <header className="border-b border-border/70 pb-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm text-muted-foreground">{projectTitle}</p>
            <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight">
              {roadmap.title}
            </h1>
            <p className="mt-3 text-pretty leading-7 text-muted-foreground">
              {roadmap.description}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {editable ? (
              <Button onClick={() => setConfirmAccept(true)} disabled={pending}>
                <CheckCircle2 aria-hidden="true" /> Подтвердить маршрут
              </Button>
            ) : null}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Действия с маршрутом">
                  <MoreHorizontal aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setFlowOpen(true)}>
                  <Network aria-hidden="true" /> Посмотреть схему
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setConfirmGenerate(true)} disabled={pending}>
                  <RefreshCw aria-hidden="true" /> Подготовить новую версию
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <div className="mt-7 grid gap-4 border-t border-border/70 pt-5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center">
          <div className="max-w-md">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Пройдено этапов</span>
              <span className="font-medium tabular-nums">
                {passedCount} из {orderedNodes.length}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-[width] duration-200 motion-reduce:transition-none"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            {currentNode ? `Сейчас: ${currentNode.title}` : "Все этапы завершены"}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock3 className="size-4" aria-hidden="true" /> Осталось около{" "}
            {formatDuration(remainingMinutes)}
          </p>
        </div>
      </header>

      <section aria-labelledby="stages-title">
        <div className="mb-5">
          <h2 id="stages-title" className="text-xl font-semibold tracking-tight">
            Этапы обучения
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Каждая следующая тема открывается после проверки практического задания.
          </p>
        </div>
        <ol className="relative">
          {orderedNodes.map((node, index) => (
            <LinearStage
              key={node.id}
              node={node}
              projectId={projectId}
              last={index === orderedNodes.length - 1}
            />
          ))}
        </ol>
      </section>

      <Dialog open={flowOpen} onOpenChange={setFlowOpen}>
        <DialogContent className="max-w-5xl p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle>Схема учебного маршрута</DialogTitle>
          </DialogHeader>
          <div className="h-[min(66vh,38rem)]">
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodesDraggable={false}
              nodesConnectable={false}
              elementsSelectable={false}
              panOnDrag
              zoomOnDoubleClick={false}
              minZoom={0.35}
              maxZoom={1.25}
              proOptions={{ hideAttribution: true }}
            />
          </div>
        </DialogContent>
      </Dialog>
      <AlertDialog open={confirmGenerate} onOpenChange={setConfirmGenerate}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Подготовить новую версию маршрута?</AlertDialogTitle>
            <AlertDialogDescription>
              Текущая версия останется в истории. Новая будет составлена на основе вашей учебной
              цели.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmGenerate(false)
                generate(true)
              }}
            >
              Подготовить маршрут
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={confirmAccept} onOpenChange={setConfirmAccept}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Подтвердить учебный маршрут?</AlertDialogTitle>
            <AlertDialogDescription>
              После подтверждения направление станет активным, а первая тема откроется для обучения.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Вернуться к проверке</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmAccept(false)
                accept()
              }}
            >
              Подтвердить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function LinearStage({
  node,
  projectId,
  last,
}: {
  node: RoadmapNodeView
  projectId: string
  last: boolean
}) {
  const accessible = ["available", "in_progress", "passed"].includes(node.status)
  const current = node.status === "in_progress" || node.status === "available"
  return (
    <li className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-4 pb-7 last:pb-0">
      {!last ? (
        <span
          className="absolute left-[1.2rem] top-10 h-[calc(100%-2rem)] w-px bg-border"
          aria-hidden="true"
        />
      ) : null}
      <span
        className={
          current
            ? "z-10 grid size-10 place-items-center rounded-full bg-primary text-sm font-medium text-primary-foreground"
            : "z-10 grid size-10 place-items-center rounded-full bg-muted text-sm font-medium text-muted-foreground"
        }
        aria-hidden="true"
      >
        {node.status === "passed" ? (
          <Check className="size-4" />
        ) : (
          String(node.orderIndex + 1).padStart(2, "0")
        )}
      </span>
      <div className={current ? "rounded-xl bg-muted/70 px-5 py-4" : "px-1 py-2"}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3
                className={
                  node.status === "passed"
                    ? "text-base font-medium text-muted-foreground"
                    : "text-base font-medium"
                }
              >
                {node.title}
              </h3>
              <span className="text-sm text-muted-foreground">{stageStatus(node.status)}</span>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              {node.learningOutcome}
            </p>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock3 className="size-3.5" aria-hidden="true" /> Около{" "}
              {formatDuration(node.estimatedMinutes)} · {stageType(node.type)}
            </p>
            {node.status === "locked" ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Сначала завершите обязательные предыдущие темы.
              </p>
            ) : null}
          </div>
          {accessible ? (
            <Button asChild variant={current ? "default" : "ghost"} size="sm" className="shrink-0">
              <Link href={`/projects/${projectId}/learn/${node.id}`}>
                {node.status === "passed" ? "Открыть" : current ? "Начать обучение" : "Открыть"}
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </li>
  )
}

function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action: ReactNode
}) {
  return (
    <section className="max-w-2xl border-l-2 border-primary px-5 py-4">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 leading-7 text-muted-foreground">{description}</p>
      <div className="mt-5">{action}</div>
    </section>
  )
}
function RoadmapLoading() {
  return (
    <section className="max-w-3xl space-y-5" aria-live="polite">
      <p className="text-sm text-muted-foreground">Подготавливаем учебный маршрут…</p>
      <Skeleton className="h-9 w-2/3" />
      <div className="space-y-5 border-t border-border/70 pt-5">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    </section>
  )
}
function formatDuration(minutes: number) {
  return minutes >= 60 ? `${Math.round(minutes / 60)} ч` : `${minutes} мин`
}
function stageStatus(status: string) {
  return (
    (
      {
        locked: "Пока закрыт",
        available: "Доступен",
        in_progress: "Текущий этап",
        passed: "Завершён",
      } as Record<string, string>
    )[status] ?? "Этап"
  )
}
function stageType(type: string) {
  return (
    (
      {
        theory: "Основы",
        practice: "Практика",
        project: "Итоговая работа",
        checkpoint: "Проверка знаний",
      } as Record<string, string>
    )[type] ?? "Учебный этап"
  )
}
