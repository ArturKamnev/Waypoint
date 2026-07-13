"use client"

import { useEffect, useMemo, useState, useTransition } from "react"
import { useForm } from "react-hook-form"
import { useRouter } from "next/navigation"
import { Background, Controls, MiniMap, ReactFlow, type Edge, type Node } from "@xyflow/react"
import { CheckCircle2, GripVertical, Plus, RefreshCw, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { ROADMAP_DIFFICULTIES, ROADMAP_NODE_TYPES } from "@learn2future/core"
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
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@learn2future/ui/components/ui/dialog"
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
import { Form } from "@learn2future/ui/components/ui/form"
import { Input } from "@learn2future/ui/components/ui/input"
import { Textarea } from "@learn2future/ui/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@learn2future/ui/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@learn2future/ui/components/ui/sheet"
import { Skeleton } from "@learn2future/ui/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@learn2future/ui/components/ui/tooltip"

import {
  acceptRoadmapAction,
  addRoadmapDependencyAction,
  addRoadmapNodeAction,
  deleteRoadmapDependencyAction,
  deleteRoadmapNodeAction,
  generateRoadmapAction,
  updateRoadmapDetailsAction,
  updateRoadmapNodeAction,
} from "../actions"
import type { RoadmapNodeView, RoadmapView } from "../roadmap.types"

type NodeFormValues = {
  title: string
  description: string
  learningOutcome: string
  difficulty: "beginner" | "intermediate" | "advanced"
  estimatedMinutes: number
  type: (typeof ROADMAP_NODE_TYPES)[number]
  orderIndex: number
  positionX: number
  positionY: number
}

const defaultNode: NodeFormValues = {
  title: "Новая тема",
  description: "Кратко опишите, зачем эта тема нужна в roadmap.",
  learningOutcome: "Сформулируйте наблюдаемый результат обучения.",
  difficulty: "beginner",
  estimatedMinutes: 60,
  type: "theory",
  orderIndex: 0,
  positionX: 0,
  positionY: 0,
}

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
  const roadmap = initialRoadmap
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [regenerateOpen, setRegenerateOpen] = useState(false)
  const [acceptOpen, setAcceptOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const nodeForm = useForm<NodeFormValues>({ defaultValues: defaultNode })
  const addForm = useForm<NodeFormValues>({ defaultValues: defaultNode })
  const roadmapForm = useForm<{ title: string; description: string }>({
    defaultValues: {
      title: initialRoadmap?.title ?? "",
      description: initialRoadmap?.description ?? "",
    },
  })

  const selectedNode = roadmap?.nodes.find((node) => node.id === selectedNodeId) ?? null
  useEffect(() => {
    if (!selectedNode) return
    nodeForm.reset(toFormValues(selectedNode))
  }, [selectedNode, nodeForm])

  const editable = roadmap?.status === "draft" || roadmap?.status === "review"
  const flowNodes = useMemo<Node[]>(
    () =>
      (roadmap?.nodes ?? []).map((node) => ({
        id: node.id,
        position: { x: node.positionX, y: node.positionY },
        data: { label: <RoadmapFlowNode node={node} /> },
        draggable: editable,
      })),
    [roadmap?.nodes, editable],
  )
  const flowEdges = useMemo<Edge[]>(
    () =>
      (roadmap?.edges ?? []).map((edge) => ({
        id: edge.id,
        source: edge.sourceNodeId,
        target: edge.targetNodeId,
        animated: edge.type === "recommended",
        label: edge.type === "required" ? "обязательно" : "рекомендовано",
        style: { strokeWidth: edge.type === "required" ? 2 : 1 },
      })),
    [roadmap?.edges],
  )

  function refreshAfter(result: { status: string; message?: string }) {
    if (result.status === "success") {
      if (result.message) toast.success(result.message)
      router.refresh()
    } else toast.error(result.message ?? "Не удалось выполнить действие.")
  }

  function runGeneration(confirmed = false) {
    startTransition(async () => {
      const result = await generateRoadmapAction(projectId, confirmed)
      if (result.status === "confirmation_required") {
        setRegenerateOpen(true)
        return
      }
      refreshAfter(result)
    })
  }

  function saveNode(values: NodeFormValues) {
    if (!roadmap || !selectedNode) return
    startTransition(async () =>
      refreshAfter(await updateRoadmapNodeAction(projectId, roadmap.id, selectedNode.id, values)),
    )
  }

  function addNode(values: NodeFormValues) {
    if (!roadmap) return
    startTransition(async () => {
      const result = await addRoadmapNodeAction(projectId, roadmap.id, {
        ...values,
        orderIndex: roadmap.nodes.length,
        positionX: (roadmap.nodes.length % 4) * 280,
        positionY: Math.floor(roadmap.nodes.length / 4) * 190,
      })
      if (result.status === "success") {
        setAddOpen(false)
        addForm.reset(defaultNode)
      }
      refreshAfter(result)
    })
  }

  if (!profileReady)
    return (
      <Card>
        <CardHeader>
          <CardTitle>Сначала завершите интервью</CardTitle>
          <CardDescription>
            Roadmap создаётся только из подтверждённого learning profile.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  if (!roadmap) return <EmptyRoadmap onGenerate={() => runGeneration()} pending={pending} />
  if (roadmap.generationState === "generating") return <RoadmapLoading />
  if (roadmap.generationState === "error")
    return (
      <Card>
        <CardHeader>
          <CardTitle>Не удалось создать roadmap</CardTitle>
          <CardDescription>
            Данные проекта сохранены. Повторная попытка запускается только по вашему действию.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => runGeneration()} disabled={pending}>
            Повторить генерацию
          </Button>
        </CardContent>
      </Card>
    )

  return (
    <TooltipProvider delayDuration={250}>
      <div className="space-y-5">
        <section className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-balance text-3xl font-semibold tracking-tight">
                {roadmap.title}
              </h1>
              <Badge variant={roadmap.status === "accepted" ? "default" : "secondary"}>
                {roadmap.status === "accepted" ? "Подтверждён" : `Черновик v${roadmap.version}`}
              </Badge>
            </div>
            <p className="max-w-3xl text-muted-foreground">{roadmap.description}</p>
            <p className="text-sm text-muted-foreground">
              Проект: {projectTitle} · ориентир {roadmap.estimatedWeeks} нед.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {editable && (
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline">Изменить roadmap</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Название и описание</DialogTitle>
                    <DialogDescription>Уточните цель текущей версии roadmap.</DialogDescription>
                  </DialogHeader>
                  <Form {...roadmapForm}>
                    <form
                      onSubmit={roadmapForm.handleSubmit((values) =>
                        startTransition(async () => {
                          if (!roadmap) return
                          refreshAfter(
                            await updateRoadmapDetailsAction(projectId, roadmap.id, values),
                          )
                        }),
                      )}
                      className="space-y-3"
                    >
                      <Input aria-label="Название roadmap" {...roadmapForm.register("title")} />
                      <Textarea
                        aria-label="Описание roadmap"
                        {...roadmapForm.register("description")}
                      />
                      <Button type="submit" className="w-full" disabled={pending}>
                        Сохранить roadmap
                      </Button>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            )}
            {editable && (
              <Dialog open={addOpen} onOpenChange={setAddOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <Plus className="mr-2 size-4" />
                    Добавить узел
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Пользовательский узел</DialogTitle>
                    <DialogDescription>
                      Добавьте только тему roadmap — уроки и задания создаются позднее.
                    </DialogDescription>
                  </DialogHeader>
                  <NodeForm
                    form={addForm}
                    onSubmit={addNode}
                    submitLabel="Добавить"
                    pending={pending}
                  />
                </DialogContent>
              </Dialog>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  onClick={() => setRegenerateOpen(true)}
                  disabled={pending}
                >
                  <RefreshCw className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Создать новую версию roadmap</TooltipContent>
            </Tooltip>
            {editable && (
              <Button onClick={() => setAcceptOpen(true)} disabled={pending}>
                <CheckCircle2 className="mr-2 size-4" />
                Подтвердить roadmap
              </Button>
            )}
          </div>
        </section>

        <div className="md:hidden">
          <MobileRoadmap nodes={roadmap.nodes} onSelect={setSelectedNodeId} />
        </div>
        <Card className="hidden overflow-hidden md:block">
          <CardContent className="h-[620px] p-0">
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              fitView
              minZoom={0.25}
              maxZoom={1.5}
              onNodeClick={(_, node) => setSelectedNodeId(node.id)}
              onNodeDragStop={(_, node) => {
                const source = roadmap?.nodes.find((item) => item.id === node.id)
                if (!roadmap || !source || !editable) return
                startTransition(async () =>
                  refreshAfter(
                    await updateRoadmapNodeAction(projectId, roadmap.id, source.id, {
                      ...toFormValues(source),
                      positionX: node.position.x,
                      positionY: node.position.y,
                    }),
                  ),
                )
              }}
            >
              <Background gap={22} size={1} />
              <MiniMap pannable zoomable />
              <Controls showInteractive={false} />
            </ReactFlow>
          </CardContent>
        </Card>

        <Sheet
          open={selectedNode !== null}
          onOpenChange={(open) => !open && setSelectedNodeId(null)}
        >
          <SheetContent side="right" className="w-full overflow-y-auto sm:w-[430px]">
            <SheetHeader>
              <SheetTitle>{selectedNode?.title}</SheetTitle>
              <SheetDescription>
                {editable
                  ? "Изменения сохраняются только для черновика."
                  : "Подтверждённая версия защищена от случайного изменения."}
              </SheetDescription>
            </SheetHeader>
            {selectedNode && (
              <div className="mt-3 space-y-5">
                {editable ? (
                  <NodeForm
                    form={nodeForm}
                    onSubmit={saveNode}
                    submitLabel="Сохранить узел"
                    pending={pending}
                  />
                ) : (
                  <>
                    <NodeDetails node={selectedNode} />
                    {["available", "in_progress", "passed"].includes(selectedNode.status) && (
                      <Button asChild className="w-full">
                        <a href={`/projects/${projectId}/learn/${selectedNode.id}`}>Открыть урок</a>
                      </Button>
                    )}
                  </>
                )}
                {editable && (
                  <Dependencies
                    roadmap={roadmap}
                    target={selectedNode}
                    pending={pending}
                    onAdd={(sourceNodeId) =>
                      startTransition(async () =>
                        refreshAfter(
                          await addRoadmapDependencyAction(projectId, roadmap.id, {
                            sourceNodeId,
                            targetNodeId: selectedNode.id,
                            type: "required",
                          }),
                        ),
                      )
                    }
                    onDelete={(edgeId) =>
                      startTransition(async () =>
                        refreshAfter(
                          await deleteRoadmapDependencyAction(projectId, roadmap.id, edgeId),
                        ),
                      )
                    }
                  />
                )}
                {editable && (
                  <Button
                    variant="destructive"
                    className="w-full"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const result = await deleteRoadmapNodeAction(
                          projectId,
                          roadmap.id,
                          selectedNode.id,
                        )
                        if (result.status === "success") setSelectedNodeId(null)
                        refreshAfter(result)
                      })
                    }
                  >
                    <Trash2 className="mr-2 size-4" />
                    Удалить узел
                  </Button>
                )}
              </div>
            )}
          </SheetContent>
        </Sheet>

        <AlertDialog open={regenerateOpen} onOpenChange={setRegenerateOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Создать новую версию?</AlertDialogTitle>
              <AlertDialogDescription>
                Текущая версия останется в истории, но новая генерация использует ещё один AI-вызов.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Отмена</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setRegenerateOpen(false)
                  runGeneration(true)
                }}
              >
                Создать версию
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog open={acceptOpen} onOpenChange={setAcceptOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Подтвердить roadmap?</AlertDialogTitle>
              <AlertDialogDescription>
                После подтверждения проект станет активным, а первый узел без обязательных
                prerequisites будет разблокирован.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Вернуться к проверке</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (!roadmap) return
                  setAcceptOpen(false)
                  startTransition(async () =>
                    refreshAfter(await acceptRoadmapAction(projectId, roadmap.id)),
                  )
                }}
              >
                Подтвердить
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  )
}

function RoadmapFlowNode({ node }: { node: RoadmapNodeView }) {
  return (
    <div className="min-w-48 rounded-lg border bg-card p-3 text-card-foreground shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <strong className="text-sm">
          {node.orderIndex + 1}. {node.title}
        </strong>
        <Badge
          variant={node.status === "available" ? "default" : "secondary"}
          className="text-[10px]"
        >
          {node.status === "available" ? "доступен" : node.type}
        </Badge>
      </div>
      <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{node.learningOutcome}</p>
    </div>
  )
}
function RoadmapLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-72" />
      <Skeleton className="h-5 w-full max-w-2xl" />
      <Card>
        <CardContent className="grid h-[480px] grid-cols-2 gap-8 p-8">
          <Skeleton className="h-28" />
          <Skeleton className="h-28 mt-32" />
          <Skeleton className="h-28 mt-10" />
          <Skeleton className="h-28 mt-44" />
        </CardContent>
      </Card>
    </div>
  )
}
function EmptyRoadmap({ onGenerate, pending }: { onGenerate: () => void; pending: boolean }) {
  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Соберите свой roadmap</CardTitle>
        <CardDescription>
          AI использует цель, уровень, доступное время, ответы интервью и prerequisites. Уроки пока
          не создаются.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={onGenerate} disabled={pending}>
          {pending ? "Генерируем…" : "Сгенерировать roadmap"}
        </Button>
      </CardContent>
    </Card>
  )
}
function MobileRoadmap({
  nodes,
  onSelect,
}: {
  nodes: RoadmapNodeView[]
  onSelect: (id: string) => void
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Последовательность тем</CardTitle>
        <CardDescription>
          На мобильном устройстве roadmap показан как удобный список.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {[...nodes]
          .sort((a, b) => a.orderIndex - b.orderIndex)
          .map((node) => (
            <button
              key={node.id}
              onClick={() => onSelect(node.id)}
              className="flex w-full items-start gap-3 rounded-lg border p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <GripVertical className="mt-0.5 size-4 text-muted-foreground" />
              <span>
                <span className="block font-medium">
                  {node.orderIndex + 1}. {node.title}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  {node.learningOutcome}
                </span>
              </span>
            </button>
          ))}
      </CardContent>
    </Card>
  )
}
function NodeDetails({ node }: { node: RoadmapNodeView }) {
  return (
    <div className="space-y-3">
      <Badge>{node.type}</Badge>
      <p>{node.description}</p>
      <p className="text-sm text-muted-foreground">Результат: {node.learningOutcome}</p>
      <p className="text-sm text-muted-foreground">
        {node.estimatedMinutes} мин · {node.difficulty}
      </p>
    </div>
  )
}
function Dependencies({
  roadmap,
  target,
  pending,
  onAdd,
  onDelete,
}: {
  roadmap: RoadmapView
  target: RoadmapNodeView
  pending: boolean
  onAdd: (id: string) => void
  onDelete: (id: string) => void
}) {
  const [source, setSource] = useState("")
  const edges = roadmap.edges.filter((edge) => edge.targetNodeId === target.id)
  return (
    <div className="space-y-3 border-t pt-4">
      <p className="text-sm font-medium">Обязательные prerequisites</p>
      <Select value={source} onValueChange={setSource}>
        <SelectTrigger>
          <SelectValue placeholder="Выберите предыдущий узел" />
        </SelectTrigger>
        <SelectContent>
          {roadmap.nodes
            .filter((node) => node.id !== target.id)
            .map((node) => (
              <SelectItem key={node.id} value={node.id}>
                {node.title}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={!source || pending}
        onClick={() => {
          onAdd(source)
          setSource("")
        }}
      >
        Добавить зависимость
      </Button>
      {edges.map((edge) => (
        <div
          key={edge.id}
          className="flex items-center justify-between rounded-md bg-muted px-3 py-2 text-sm"
        >
          <span>
            {roadmap.nodes.find((node) => node.id === edge.sourceNodeId)?.title ?? "Узел"}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={pending}
            onClick={() => onDelete(edge.id)}
          >
            <Trash2 className="size-4" />
            <span className="sr-only">Удалить связь</span>
          </Button>
        </div>
      ))}
    </div>
  )
}
function NodeForm({
  form,
  onSubmit,
  submitLabel,
  pending,
}: {
  form: ReturnType<typeof useForm<NodeFormValues>>
  onSubmit: (values: NodeFormValues) => void
  submitLabel: string
  pending: boolean
}) {
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
        <Input aria-label="Название узла" {...form.register("title")} />
        <Textarea aria-label="Описание узла" {...form.register("description")} />
        <Textarea aria-label="Результат обучения" {...form.register("learningOutcome")} />
        <div className="grid grid-cols-2 gap-3">
          <Select
            value={form.watch("type")}
            onValueChange={(value) => form.setValue("type", value as NodeFormValues["type"])}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROADMAP_NODE_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={form.watch("difficulty")}
            onValueChange={(value) =>
              form.setValue("difficulty", value as NodeFormValues["difficulty"])
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROADMAP_DIFFICULTIES.map((difficulty) => (
                <SelectItem key={difficulty} value={difficulty}>
                  {difficulty}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input
            aria-label="Минуты"
            type="number"
            {...form.register("estimatedMinutes", { valueAsNumber: true })}
          />
          <Input
            aria-label="Порядок"
            type="number"
            {...form.register("orderIndex", { valueAsNumber: true })}
          />
        </div>
        <Button type="submit" className="w-full" disabled={pending}>
          {submitLabel}
        </Button>
      </form>
    </Form>
  )
}
function toFormValues(node: RoadmapNodeView): NodeFormValues {
  return {
    title: node.title,
    description: node.description,
    learningOutcome: node.learningOutcome,
    difficulty: node.difficulty as NodeFormValues["difficulty"],
    estimatedMinutes: node.estimatedMinutes,
    type: node.type,
    orderIndex: node.orderIndex,
    positionX: node.positionX,
    positionY: node.positionY,
  }
}
