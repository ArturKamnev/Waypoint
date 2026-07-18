"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@learn2future/ui/components/ui/alert-dialog"
import { Badge } from "@learn2future/ui/components/ui/badge"
import { Button } from "@learn2future/ui/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"
import { Input } from "@learn2future/ui/components/ui/input"
import { Label } from "@learn2future/ui/components/ui/label"
import { Slider } from "@learn2future/ui/components/ui/slider"
import { Switch } from "@learn2future/ui/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@learn2future/ui/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@learn2future/ui/components/ui/tabs"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { useMemo, useState, useTransition } from "react"

import {
  activateAiRuntimeConfig,
  createAiRuntimeDraft,
  discardAiRuntimeDraft,
  rollbackAiRuntimeConfig,
  saveAiRuntimeDraft,
  validateAiRuntimeDraft,
} from "../actions"
import type { AiRuntimeConfigInput } from "../schemas"

const taskLabels: Record<string, string> = {
  goal_validation: "Проверка учебной цели",
  interview_generation: "Вопросы интервью",
  interview_summary: "Учебный профиль",
  roadmap_generation: "Учебный маршрут",
  roadmap_review: "Проверка маршрута",
  lesson_generation: "Создание урока",
  practice_generation: "Практическое задание",
  answer_evaluation: "Проверка ответа",
  evaluation_review: "Дополнительная проверка",
  hint_generation: "Создание подсказки",
}

type ConfigVersion = {
  id: string
  version: number
  status: string
  changeReason: string
  createdAt: string
  activatedAt: string | null
}

export function AiControlCenter({
  canEdit,
  initialConfig,
  versions,
  activeId,
  controlPlaneV2 = false,
}: {
  canEdit: boolean
  initialConfig: AiRuntimeConfigInput
  versions: ConfigVersion[]
  activeId: string | null
  controlPlaneV2?: boolean
}) {
  const router = useRouter()
  const [config, setConfig] = useState(initialConfig)
  const [draftId, setDraftId] = useState<string | null>(
    versions.find((v) => v.status === "draft")?.id ?? null,
  )
  const [reason, setReason] = useState("")
  const [pending, startTransition] = useTransition()
  const active = versions.find((version) => version.id === activeId)
  const latestArchived = versions.find((version) => version.status === "archived")
  const update = (next: Partial<AiRuntimeConfigInput>) =>
    setConfig((current) => ({ ...current, ...next }))
  const save = () =>
    startTransition(async () => {
      try {
        if (!reason.trim()) throw new Error("Укажите причину изменения.")
        if (!draftId) {
          const draft = await createAiRuntimeDraft({ config, reason })
          setDraftId(draft.id)
          toast.success(`Создан черновик версии ${draft.version}.`)
        } else {
          await saveAiRuntimeDraft({ configId: draftId, config, reason })
          toast.success("Черновик сохранён.")
        }
        router.refresh()
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Не удалось сохранить черновик.")
      }
    })
  const validate = () =>
    startTransition(async () => {
      try {
        if (!draftId) throw new Error("Сначала создайте черновик.")
        const result = await validateAiRuntimeDraft({ configId: draftId })
        toast.success(`Проверка пройдена: ${result.taskCount} типов задач.`)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Проверка не пройдена.")
      }
    })
  const changeTask = (task: string, field: string, value: string | number | boolean) =>
    setConfig((current) => {
      const existing = current.routingRules[task]
      if (!existing) return current
      const setting = {
        enabled: true,
        timeoutMs: current.taskTimeoutMs[task] ?? 30000,
        maxOutputTokens: current.maxOutputTokens,
        maxAttempts: current.maxAttempts,
        repairEnabled: current.repairEnabled,
        deterministicFallbackEnabled: current.deterministicFallbackEnabled,
        strictJsonSchema: task !== "hint_generation",
        ...current.taskSettings[task],
        [field]: value,
      }
      const updatedRule =
        field === "provider"
          ? { ...existing, primary: { ...existing.primary, provider: String(value) } }
          : field === "model"
            ? { ...existing, primary: { ...existing.primary, model: String(value) } }
            : field === "fallbacks"
              ? {
                  ...existing,
                  fallbacks: String(value)
                    .split(",")
                    .map((model) => model.trim())
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((model) => ({ provider: existing.primary.provider, model })),
                }
              : existing
      return {
        ...current,
        taskSettings: { ...current.taskSettings, [task]: setting },
        taskTimeoutMs:
          field === "timeoutMs"
            ? { ...current.taskTimeoutMs, [task]: Number(value) }
            : current.taskTimeoutMs,
        routingRules: { ...current.routingRules, [task]: updatedRule },
      }
    })
  const readonly = !canEdit || pending
  const routingReadonly = readonly || controlPlaneV2
  const summary = useMemo(
    () =>
      `${config.mode === "free_alpha" ? "Бесплатный альфа-режим" : "Стабильный режим"} · ${config.enabled ? "Наставник включён" : "Наставник выключен"}`,
    [config.enabled, config.mode],
  )
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>Общее состояние</CardTitle>
          <CardDescription>
            {summary}. Активная версия: {active ? active.version : "конфигурация сервера"}.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <label className="flex items-center gap-3 rounded-md border p-3">
            <Switch
              checked={config.enabled}
              disabled={readonly}
              onCheckedChange={(enabled) => update({ enabled })}
            />
            Наставник включён
          </label>
          <div className="space-y-1">
            <Label>Режим</Label>
            <select
              disabled={readonly}
              value={config.mode}
              onChange={(event) =>
                update({ mode: event.target.value as AiRuntimeConfigInput["mode"] })
              }
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="free_alpha">Бесплатный альфа-режим</option>
              <option value="stable">Стабильный режим</option>
            </select>
          </div>
          <p className="text-sm">Подключение сервисов определяется конфигурацией сервера.</p>
        </CardContent>
      </Card>
      <Tabs defaultValue="models">
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="models">Маршрутизация моделей</TabsTrigger>
          <TabsTrigger value="limits">Лимиты и бюджеты</TabsTrigger>
          <TabsTrigger value="reliability">Надёжность</TabsTrigger>
          <TabsTrigger value="versions">История версий</TabsTrigger>
        </TabsList>
        <TabsContent value="models" className="space-y-4">
          {controlPlaneV2 ? (
            <Card>
              <CardContent className="pt-6 text-sm text-muted-foreground">
                Маршруты и пулы публикуются из реестра Control Plane V2. Произвольные slug
                в snapshot отключены: совместимость определяется probe, health и capabilities
                зарегистрированной модели.
              </CardContent>
            </Card>
          ) : null}
          <Card>
            <CardHeader>
              <CardTitle>Модели по типам задач</CardTitle>
              <CardDescription>
                Резервные модели указываются через запятую, не более двух. Настройки сохраняются
                только после проверки конфигурации.
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Задача</TableHead>
                    <TableHead>Вкл.</TableHead>
                    <TableHead>Сервис</TableHead>
                    <TableHead>Основная модель</TableHead>
                    <TableHead>Резервные модели</TableHead>
                    <TableHead>Тайм-аут</TableHead>
                    <TableHead>Лимит ответа</TableHead>
                    <TableHead>Восстановление</TableHead>
                    <TableHead>Резерв</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(config.routingRules).map(([task, rule]) => {
                    const setting = config.taskSettings[task] ?? {
                      enabled: true,
                      timeoutMs: config.taskTimeoutMs[task] ?? 30000,
                      maxOutputTokens: config.maxOutputTokens,
                      maxAttempts: config.maxAttempts,
                      repairEnabled: config.repairEnabled,
                      deterministicFallbackEnabled: config.deterministicFallbackEnabled,
                      strictJsonSchema: task !== "hint_generation",
                    }
                    return (
                      <TableRow key={task}>
                        <TableCell className="min-w-44 font-medium">{taskLabels[task]}</TableCell>
                        <TableCell>
                          <Switch
                            checked={setting.enabled}
                            disabled={routingReadonly}
                            onCheckedChange={(value) => changeTask(task, "enabled", value)}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            disabled={routingReadonly}
                            value={rule.primary.provider}
                            onChange={(event) => changeTask(task, "provider", event.target.value)}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            disabled={routingReadonly}
                            value={rule.primary.model}
                            onChange={(event) => changeTask(task, "model", event.target.value)}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            disabled={readonly}
                            value={(rule.fallbacks ?? (rule.fallback ? [rule.fallback] : []))
                              .map((item) => item.model)
                              .join(", ")}
                            onChange={(event) => changeTask(task, "fallbacks", event.target.value)}
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            disabled={readonly}
                            type="number"
                            min="1000"
                            max="120000"
                            value={setting.timeoutMs}
                            onChange={(event) =>
                              changeTask(task, "timeoutMs", Number(event.target.value))
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            disabled={readonly}
                            type="number"
                            min="64"
                            max="16000"
                            value={setting.maxOutputTokens}
                            onChange={(event) =>
                              changeTask(task, "maxOutputTokens", Number(event.target.value))
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={setting.repairEnabled}
                            disabled={readonly}
                            onCheckedChange={(value) => changeTask(task, "repairEnabled", value)}
                          />
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={setting.deterministicFallbackEnabled}
                            disabled={readonly}
                            onCheckedChange={(value) =>
                              changeTask(task, "deterministicFallbackEnabled", value)
                            }
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="limits" className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Лимиты пользователей</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(
                [
                  ["user", "Обычный пользователь"],
                  ["alpha", "Альфа-пользователь"],
                  ["admin", "Администратор"],
                  ["adminTest", "Тестовые запросы"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <Label>{label}</Label>
                  <Input
                    disabled={readonly}
                    type="number"
                    min="1"
                    value={config.roleLimits[key]}
                    onChange={(event) =>
                      update({
                        roleLimits: { ...config.roleLimits, [key]: Number(event.target.value) },
                      })
                    }
                  />
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Бюджеты</CardTitle>
              <CardDescription>Environment лимит остаётся верхней границей.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label>Дневной бюджет, USD</Label>
                <Input
                  disabled={readonly}
                  type="number"
                  min="0.01"
                  value={config.budgets.dailyUsd}
                  onChange={(event) =>
                    update({
                      budgets: { ...config.budgets, dailyUsd: Number(event.target.value) },
                      globalDailyBudgetUsd: Number(event.target.value),
                    })
                  }
                />
              </div>
              <div>
                <Label>Месячный бюджет, USD</Label>
                <Input
                  disabled={readonly}
                  type="number"
                  min="0.01"
                  value={config.budgets.monthlyUsd}
                  onChange={(event) =>
                    update({
                      budgets: { ...config.budgets, monthlyUsd: Number(event.target.value) },
                    })
                  }
                />
              </div>
              <Label>Порог предупреждения: {config.budgets.warningPercent}%</Label>
              <Slider
                disabled={readonly}
                min={1}
                max={100}
                step={1}
                value={[config.budgets.warningPercent]}
                onValueChange={([warningPercent = config.budgets.warningPercent]) =>
                  update({ budgets: { ...config.budgets, warningPercent } })
                }
              />
              <label className="flex items-center gap-3">
                <Switch
                  checked={config.budgets.hardStop}
                  disabled={readonly}
                  onCheckedChange={(hardStop) =>
                    update({ budgets: { ...config.budgets, hardStop } })
                  }
                />
                Жёсткая остановка бюджета
              </label>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="reliability" className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Надёжность и резерв</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <label className="flex items-center gap-3">
                <Switch
                  checked={config.repairEnabled}
                  disabled={readonly}
                  onCheckedChange={(repairEnabled) => update({ repairEnabled })}
                />
                Восстановление ответа
              </label>
              <label className="flex items-center gap-3">
                <Switch
                  checked={config.deterministicFallbackEnabled}
                  disabled={readonly}
                  onCheckedChange={(deterministicFallbackEnabled) =>
                    update({ deterministicFallbackEnabled })
                  }
                />
                Предсказуемый резервный сценарий
              </label>
              <label className="flex items-center gap-3">
                <Switch
                  checked={config.reliability.circuitBreakerEnabled}
                  disabled={readonly}
                  onCheckedChange={(circuitBreakerEnabled) =>
                    update({ reliability: { ...config.reliability, circuitBreakerEnabled } })
                  }
                />
                Автоматическая защита от сбоев
              </label>
              <div>
                <Label>Ошибок до срабатывания защиты</Label>
                <Input
                  disabled={readonly}
                  type="number"
                  min="1"
                  max="10"
                  value={config.circuitBreaker.failureThreshold}
                  onChange={(event) =>
                    update({
                      circuitBreaker: {
                        ...config.circuitBreaker,
                        failureThreshold: Number(event.target.value),
                      },
                    })
                  }
                />
              </div>
              <div>
                <Label>Кэш сведений о возможностях, секунд</Label>
                <Input
                  disabled={readonly}
                  type="number"
                  min="60"
                  max="3600"
                  value={config.capabilityRegistryCacheSeconds}
                  onChange={(event) =>
                    update({ capabilityRegistryCacheSeconds: Number(event.target.value) })
                  }
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Пороговые значения проверки</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label>Низкая уверенность</Label>
                <Input
                  disabled={readonly}
                  type="number"
                  min="0"
                  max="1"
                  step="0.01"
                  value={config.confidenceThreshold}
                  onChange={(event) => update({ confidenceThreshold: Number(event.target.value) })}
                />
              </div>
              <div>
                <Label>Порог дополнительной проверки</Label>
                <Input
                  disabled={readonly}
                  type="number"
                  min="0"
                  max="1"
                  step="0.01"
                  value={config.secondaryReviewThreshold}
                  onChange={(event) =>
                    update({ secondaryReviewThreshold: Number(event.target.value) })
                  }
                />
              </div>
              <div>
                <Label>Проходной балл по умолчанию</Label>
                <Input
                  disabled={readonly}
                  type="number"
                  min="0"
                  max="100"
                  value={config.evaluation.defaultPassingScore}
                  onChange={(event) =>
                    update({
                      evaluation: {
                        ...config.evaluation,
                        defaultPassingScore: Number(event.target.value),
                      },
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="versions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>История версий</CardTitle>
              <CardDescription>Активная версия не редактируется напрямую.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {versions.map((version) => (
                <div
                  key={version.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 text-sm"
                >
                  <span>
                    Версия {version.version} · {version.changeReason}
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge>
                      {version.status === "active"
                        ? "Активна"
                        : version.status === "draft"
                          ? "Черновик"
                          : "Архив"}
                    </Badge>
                    <span>
                      {new Date(version.activatedAt ?? version.createdAt).toLocaleString("ru-RU", {
                        timeZone: "UTC",
                      })}
                    </span>
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <Card>
        <CardHeader>
          <CardTitle>Работа с черновиком</CardTitle>
          <CardDescription>
            {canEdit
              ? "Изменения сохраняются только в черновик. Для опасных действий требуется причина и подтверждение."
              : "Режим чтения: изменять конфигурацию может только суперадминистратор."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="min-w-72 flex-1 space-y-1">
            <Label>Причина изменения</Label>
            <Input
              disabled={readonly}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Например: проверка резервной модели"
            />
          </div>
          <Button disabled={readonly} onClick={save}>
            {draftId ? "Сохранить черновик" : "Создать черновик"}
          </Button>
          <Button variant="outline" disabled={readonly || !draftId} onClick={validate}>
            Проверить конфигурацию
          </Button>
          {draftId && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={readonly}>
                  Отменить изменения
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Отменить черновик?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Черновик будет архивирован. Введите «ОТМЕНИТЬ» в поле подтверждения.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <Label htmlFor="discard-confirmation" className="sr-only">
                  Подтверждение отмены черновика
                </Label>
                <Input id="discard-confirmation" placeholder="ОТМЕНИТЬ" />
                <AlertDialogFooter>
                  <AlertDialogCancel>Назад</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      const confirmation =
                        (document.getElementById("discard-confirmation") as HTMLInputElement | null)
                          ?.value ?? ""
                      startTransition(async () => {
                        try {
                          await discardAiRuntimeDraft({
                            configId: draftId,
                            reason: reason || "Черновик отменён",
                            confirmation,
                          })
                          setDraftId(null)
                          router.refresh()
                          toast.success("Черновик архивирован.")
                        } catch (error) {
                          toast.error(
                            error instanceof Error
                              ? error.message
                              : "Не удалось отменить черновик.",
                          )
                        }
                      })
                    }}
                  >
                    Подтвердить
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </CardContent>
      </Card>
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle>Опасная зона</CardTitle>
          <CardDescription>
            Активация и rollback выполняются только суперадминистратором с audit log.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={readonly || !draftId}>
                Активировать черновик
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Активировать новую версию?</AlertDialogTitle>
                <AlertDialogDescription>
                  Текущая активная версия будет архивирована. Введите «АКТИВИРОВАТЬ».
                </AlertDialogDescription>
              </AlertDialogHeader>
              <Label htmlFor="activate-confirmation" className="sr-only">
                Подтверждение активации версии
              </Label>
              <Input id="activate-confirmation" placeholder="АКТИВИРОВАТЬ" />
              <AlertDialogFooter>
                <AlertDialogCancel>Отмена</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => {
                    const confirmation =
                      (document.getElementById("activate-confirmation") as HTMLInputElement | null)
                        ?.value ?? ""
                    startTransition(async () => {
                      try {
                        await activateAiRuntimeConfig({
                          configId: draftId!,
                          reason: reason || "Активация AI-конфигурации",
                          confirmation,
                        })
                        setDraftId(null)
                        router.refresh()
                        toast.success("Конфигурация активирована.")
                      } catch (error) {
                        toast.error(
                          error instanceof Error ? error.message : "Активация не выполнена.",
                        )
                      }
                    })
                  }}
                >
                  Активировать
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          {latestArchived && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={readonly}>
                  Вернуть предыдущую версию
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Создать черновик отката?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Будет создан новый черновик на основе архивной версии. Введите «ОТКАТИТЬ».
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <Label htmlFor="rollback-confirmation" className="sr-only">
                  Подтверждение создания черновика отката
                </Label>
                <Input id="rollback-confirmation" placeholder="ОТКАТИТЬ" />
                <AlertDialogFooter>
                  <AlertDialogCancel>Отмена</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      const confirmation =
                        (
                          document.getElementById(
                            "rollback-confirmation",
                          ) as HTMLInputElement | null
                        )?.value ?? ""
                      startTransition(async () => {
                        try {
                          const draft = await rollbackAiRuntimeConfig({
                            configId: latestArchived.id,
                            reason: reason || "Откат конфигурации",
                            confirmation,
                          })
                          setDraftId(draft.id)
                          router.refresh()
                          toast.success("Создан черновик отката.")
                        } catch (error) {
                          toast.error(error instanceof Error ? error.message : "Откат не создан.")
                        }
                      })
                    }}
                  >
                    Создать откат
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
