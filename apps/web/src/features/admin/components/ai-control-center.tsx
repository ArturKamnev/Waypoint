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
import { getMessages } from "@/features/presentation/messages"
import type { Locale } from "@/i18n/config"

type ConfigVersion = {
  id: string
  version: number
  status: string
  changeReason: string
  createdAt: string
  activatedAt: string | null
}

function taskLabel(
  copy: ReturnType<typeof getMessages>["admin"]["aiControl"],
  task: string,
): string {
  const labels: Record<string, string> = {
    goal_validation: copy.taskGoalValidation,
    interview_generation: copy.taskInterviewGeneration,
    interview_summary: copy.taskInterviewSummary,
    roadmap_generation: copy.taskRoadmapGeneration,
    roadmap_review: copy.taskRoadmapReview,
    lesson_generation: copy.taskLessonGeneration,
    practice_generation: copy.taskPracticeGeneration,
    answer_evaluation: copy.taskAnswerEvaluation,
    evaluation_review: copy.taskEvaluationReview,
    hint_generation: copy.taskHintGeneration,
  }
  return labels[task] ?? task
}

function actionErrorMessage(
  copy: ReturnType<typeof getMessages>["admin"]["aiControl"],
  error: unknown,
  fallback: string,
) {
  const code = error instanceof Error ? error.message : ""
  if (code === "AI_CONFIG_DRAFT_REQUIRED" || code === "AI_CONFIG_DRAFT_NOT_READY") {
    return copy.draftRequired
  }
  if (code === "ADMIN_INVALID_INPUT") return copy.reasonRequired
  return fallback
}

export function AiControlCenter({
  canEdit,
  initialConfig,
  versions,
  activeId,
  controlPlaneV2 = false,
  locale,
}: {
  canEdit: boolean
  initialConfig: AiRuntimeConfigInput
  versions: ConfigVersion[]
  activeId: string | null
  controlPlaneV2?: boolean
  locale: Locale
}) {
  const copy = getMessages(locale).admin.aiControl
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
        if (!reason.trim()) throw new Error(copy.reasonRequired)
        if (!draftId) {
          const draft = await createAiRuntimeDraft({ config, reason })
          setDraftId(draft.id)
          toast.success(copy.draftCreated.replace("{version}", String(draft.version)))
        } else {
          await saveAiRuntimeDraft({ configId: draftId, config, reason })
          toast.success(copy.draftSaved)
        }
        router.refresh()
      } catch (error) {
        toast.error(actionErrorMessage(copy, error, copy.saveFailed))
      }
    })
  const validate = () =>
    startTransition(async () => {
      try {
        if (!draftId) throw new Error(copy.draftRequired)
        const result = await validateAiRuntimeDraft({ configId: draftId })
        toast.success(copy.validationPassed.replace("{count}", String(result.taskCount)))
      } catch (error) {
        toast.error(actionErrorMessage(copy, error, copy.validationFailed))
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
      `${config.mode === "free_alpha" ? copy.freeAlphaMode : copy.stableMode} · ${config.enabled ? copy.mentorEnabled : copy.mentorDisabled}`,
    [config.enabled, config.mode, copy],
  )
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>{copy.generalStatus}</CardTitle>
          <CardDescription>
            {summary}. {copy.activeVersion.replace("{version}", String(active?.version ?? copy.serverConfiguration))}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <label className="flex items-center gap-3 rounded-md border p-3">
            <Switch
              checked={config.enabled}
              disabled={readonly}
              onCheckedChange={(enabled) => update({ enabled })}
            />
            {copy.mentorEnabled}
          </label>
          <div className="space-y-1">
            <Label>{copy.mode}</Label>
            <select
              disabled={readonly}
              value={config.mode}
              onChange={(event) =>
                update({ mode: event.target.value as AiRuntimeConfigInput["mode"] })
              }
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="free_alpha">{copy.freeAlphaMode}</option>
              <option value="stable">{copy.stableMode}</option>
            </select>
          </div>
          <p className="text-sm">{copy.serverConfigurationNotice}</p>
        </CardContent>
      </Card>
      <Tabs defaultValue="models">
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="models">{copy.modelsTab}</TabsTrigger>
          <TabsTrigger value="limits">{copy.limitsTab}</TabsTrigger>
          <TabsTrigger value="reliability">{copy.reliabilityTab}</TabsTrigger>
          <TabsTrigger value="versions">{copy.versionsTab}</TabsTrigger>
        </TabsList>
        <TabsContent value="models" className="space-y-4">
          {controlPlaneV2 ? (
            <Card>
              <CardContent className="pt-6 text-sm text-muted-foreground">
                {copy.controlPlaneNotice}
              </CardContent>
            </Card>
          ) : null}
          <Card>
            <CardHeader>
              <CardTitle>{copy.taskModels}</CardTitle>
              <CardDescription>
                {copy.taskModelsDescription}
              </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{getMessages(locale).admin.task}</TableHead>
                    <TableHead>{copy.enabledColumn}</TableHead>
                    <TableHead>{copy.provider}</TableHead>
                    <TableHead>{copy.primaryModel}</TableHead>
                    <TableHead>{copy.fallbackModels}</TableHead>
                    <TableHead>{copy.timeout}</TableHead>
                    <TableHead>{copy.outputLimit}</TableHead>
                    <TableHead>{copy.responseHealing}</TableHead>
                    <TableHead>{copy.fallback}</TableHead>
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
                        <TableCell className="min-w-44 font-medium">{taskLabel(copy, task)}</TableCell>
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
              <CardTitle>{copy.userLimits}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(
                [
                  ["user", copy.regularUser],
                  ["alpha", copy.alphaUser],
                  ["admin", copy.adminUser],
                  ["adminTest", copy.testRequests],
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
              <CardTitle>{copy.budgets}</CardTitle>
              <CardDescription>{copy.environmentLimitNotice}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label>{copy.dailyBudget}</Label>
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
                <Label>{copy.monthlyBudget}</Label>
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
              <Label>{copy.warningThreshold.replace("{percent}", String(config.budgets.warningPercent))}</Label>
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
                {copy.hardBudgetStop}
              </label>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="reliability" className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{copy.reliabilityAndFallback}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <label className="flex items-center gap-3">
                <Switch
                  checked={config.repairEnabled}
                  disabled={readonly}
                  onCheckedChange={(repairEnabled) => update({ repairEnabled })}
                />
                {copy.responseHealing}
              </label>
              <label className="flex items-center gap-3">
                <Switch
                  checked={config.deterministicFallbackEnabled}
                  disabled={readonly}
                  onCheckedChange={(deterministicFallbackEnabled) =>
                    update({ deterministicFallbackEnabled })
                  }
                />
                {copy.deterministicFallback}
              </label>
              <label className="flex items-center gap-3">
                <Switch
                  checked={config.reliability.circuitBreakerEnabled}
                  disabled={readonly}
                  onCheckedChange={(circuitBreakerEnabled) =>
                    update({ reliability: { ...config.reliability, circuitBreakerEnabled } })
                  }
                />
                {copy.circuitBreaker}
              </label>
              <div>
                <Label>{copy.failuresBeforeCircuit}</Label>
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
                <Label>{copy.capabilitiesCache}</Label>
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
              <CardTitle>{copy.evaluationThresholds}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label>{copy.lowConfidence}</Label>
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
                <Label>{copy.secondaryReviewThreshold}</Label>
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
                <Label>{copy.defaultPassingScore}</Label>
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
              <CardTitle>{copy.versionHistory}</CardTitle>
              <CardDescription>{getMessages(locale).admin.mentorSettingsDescription}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {versions.map((version) => (
                <div
                  key={version.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 text-sm"
                >
                  <span>
                    {copy.version.replace("{version}", String(version.version)).replace("{reason}", version.changeReason)}
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge>
                      {version.status === "active" || version.status === "published"
                        ? copy.active
                        : version.status === "draft"
                          ? copy.draft
                          : copy.archived}
                    </Badge>
                    <span>
                      {new Date(version.activatedAt ?? version.createdAt).toLocaleString(locale === "ru" ? "ru-RU" : "en-US", {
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
          <CardTitle>{copy.draftWorkspace}</CardTitle>
          <CardDescription>
            {canEdit
              ? copy.draftWorkspaceEditable
              : copy.draftWorkspaceReadonly}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="min-w-72 flex-1 space-y-1">
            <Label>{copy.changeReason}</Label>
            <Input
              disabled={readonly}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={copy.changeReasonPlaceholder}
            />
          </div>
          <Button disabled={readonly} onClick={save}>
            {draftId ? copy.saveDraft : copy.createDraft}
          </Button>
          <Button variant="outline" disabled={readonly || !draftId} onClick={validate}>
            {copy.validateConfiguration}
          </Button>
          {draftId && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={readonly}>
                  {copy.discardChanges}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{copy.discardDraftTitle}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {copy.discardDraftDescription.replace("{confirmation}", copy.discardConfirmation)}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <Label htmlFor="discard-confirmation" className="sr-only">
                  {copy.discardConfirmationLabel}
                </Label>
                <Input id="discard-confirmation" placeholder={copy.discardConfirmation} />
                <AlertDialogFooter>
                  <AlertDialogCancel>{copy.back}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      const confirmation =
                        (document.getElementById("discard-confirmation") as HTMLInputElement | null)
                          ?.value ?? ""
                      startTransition(async () => {
                        try {
                          await discardAiRuntimeDraft({
                            configId: draftId,
                            reason: reason || copy.discardChanges,
                            confirmation,
                          })
                          setDraftId(null)
                          router.refresh()
                          toast.success(copy.discardSuccess)
                        } catch (error) {
                          toast.error(actionErrorMessage(copy, error, copy.discardFailed))
                        }
                      })
                    }}
                  >
                    {copy.confirm}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </CardContent>
      </Card>
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle>{copy.dangerZone}</CardTitle>
          <CardDescription>
            {copy.dangerZoneDescription}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={readonly || !draftId}>
                {copy.activateDraft}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{copy.activateTitle}</AlertDialogTitle>
                <AlertDialogDescription>
                  {copy.activateDescription.replace("{confirmation}", copy.activateConfirmation)}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <Label htmlFor="activate-confirmation" className="sr-only">
                {copy.activateConfirmationLabel}
              </Label>
              <Input id="activate-confirmation" placeholder={copy.activateConfirmation} />
              <AlertDialogFooter>
                <AlertDialogCancel>{copy.cancel}</AlertDialogCancel>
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
                          reason: reason || copy.activateDraft,
                          confirmation,
                        })
                        setDraftId(null)
                        router.refresh()
                        toast.success(copy.activateSuccess)
                      } catch (error) {
                        toast.error(actionErrorMessage(copy, error, copy.activateFailed))
                      }
                    })
                  }}
                >
                  {copy.activateDraft}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          {latestArchived && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={readonly}>
                  {copy.rollback}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{copy.rollbackTitle}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {copy.rollbackDescription.replace("{confirmation}", copy.rollbackConfirmation)}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <Label htmlFor="rollback-confirmation" className="sr-only">
                  {copy.rollbackConfirmationLabel}
                </Label>
                <Input id="rollback-confirmation" placeholder={copy.rollbackConfirmation} />
                <AlertDialogFooter>
                  <AlertDialogCancel>{copy.cancel}</AlertDialogCancel>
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
                            reason: reason || copy.rollback,
                            confirmation,
                          })
                          setDraftId(draft.id)
                          router.refresh()
                          toast.success(copy.rollbackSuccess)
                        } catch (error) {
                          toast.error(actionErrorMessage(copy, error, copy.rollbackFailed))
                        }
                      })
                    }}
                  >
                    {copy.rollback}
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
