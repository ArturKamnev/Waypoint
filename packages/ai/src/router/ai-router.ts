import type { z } from "zod"

import { AiRouterError, normalizeAiError } from "../errors/ai-error"
import type { AiProvider } from "../providers/provider"
import { calculateEstimatedCostUsd, modelPricingKey } from "../usage/pricing"
import type { AiOperationLogEntry, AiOperationLogger } from "../logging/ai-operation-logger"
import type {
  AiProviderName,
  AiRequestLog,
  AiRouteCandidate,
  AiRouterConfig,
  AiRouterExecuteInput,
  AiRouterResult,
  AiUsageStore,
} from "./types"

export interface AiRouterDependencies {
  providers: readonly AiProvider[]
  usageStore: AiUsageStore
  now?: () => Date
  logger?: AiOperationLogger
}

interface ProviderAttempt {
  candidate: AiRouteCandidate
  provider: AiProviderName
  inputTokens: number
  outputTokens: number
  actualModel?: string | undefined
  finishReason?: string | null | undefined
  httpStatus?: number | undefined
  contentType?: "string" | "array" | "null" | "object" | undefined
  contentLength?: number | undefined
  responseFormatUsed?: "json_object" | "json_schema" | undefined
  strictMode?: boolean | undefined
  requireParameters?: boolean | undefined
}

export class AiRouter {
  private readonly providers: Map<AiProviderName, AiProvider>
  private readonly inFlightRequestIds = new Set<string>()
  private readonly now: () => Date

  constructor(
    private readonly config: AiRouterConfig,
    private readonly dependencies: AiRouterDependencies,
  ) {
    this.providers = new Map(dependencies.providers.map((provider) => [provider.name, provider]))
    this.now = dependencies.now ?? (() => new Date())
  }

  async execute<TSchema extends z.ZodType>(
    input: AiRouterExecuteInput<TSchema>,
  ): Promise<AiRouterResult<TSchema>> {
    const startedAt = this.now()
    const initialAttempt = this.initialAttempt(input.taskType)
    let attemptForLog = initialAttempt
    let repairAttempted = false
    this.log("info", {
      event: "started",
      requestId: input.requestId,
      taskType: input.taskType,
      provider: initialAttempt.provider,
      model: initialAttempt.candidate.model,
    })

    try {
      await this.assertRequestAllowed(input, startedAt)

      const rule = this.config.routingRules[input.taskType]
      const candidates = rule.fallback ? [rule.primary, rule.fallback] : [rule.primary]
      let lastError: AiRouterError | undefined
      let compactRetryUsed = false

      for (const candidate of candidates) {
        let activeInput = input.input
        for (let retry = 0; retry < 2; retry += 1) {
          try {
            attemptForLog = {
              candidate,
              provider: candidate.provider,
              inputTokens: 0,
              outputTokens: 0,
            }
            this.log("info", {
              event: "attempt",
              requestId: input.requestId,
              taskType: input.taskType,
              provider: candidate.provider,
              model: candidate.model,
              attempt: retry + 1,
            })
            const provider = this.providers.get(candidate.provider)
            if (
              activeInput.structuredOutput &&
              provider?.isStructuredOutputModelAvailable &&
              !(await provider.isStructuredOutputModelAvailable(candidate.model, new AbortController().signal))
            ) {
              this.log("info", {
                event: "warning", requestId: input.requestId, taskType: input.taskType,
                provider: candidate.provider, model: candidate.model, errorCode: "AI_PROVIDER_UNSUPPORTED_SCHEMA",
              })
              break
            }
            const attempt = await this.executeProviderAttempt(candidate, { ...input, input: activeInput })
            attemptForLog = attempt
            this.log("info", {
              event: "response", requestId: input.requestId, taskType: input.taskType,
              provider: attempt.provider, model: attempt.candidate.model, requestedModel: attempt.candidate.model,
              ...(attempt.actualModel === undefined ? {} : { actualModel: attempt.actualModel }),
              ...(attempt.finishReason === undefined ? {} : { finishReason: attempt.finishReason }),
              ...(attempt.contentType === undefined ? {} : { contentType: attempt.contentType }),
              ...(attempt.contentLength === undefined ? {} : { contentLength: attempt.contentLength }),
              responseFormatUsed: attempt.responseFormatUsed ?? (activeInput.structuredOutput ? "json_schema" : "json_object"),
              ...(activeInput.structuredOutput ? { schemaName: activeInput.structuredOutput.name } : {}),
              strictMode: attempt.strictMode ?? Boolean(activeInput.structuredOutput?.strict),
              requireParameters: attempt.requireParameters ?? Boolean(activeInput.requireParameters),
            })
            let parsedJson: unknown
            try {
              parsedJson = attempt.structuredOutput ?? this.parseResponseJson(attempt.content ?? "")
            } catch (error) {
              this.log("info", {
                event: "validation", requestId: input.requestId, taskType: input.taskType,
                provider: attempt.provider, model: attempt.candidate.model,
                jsonParseSucceeded: false, zodValidationSucceeded: false,
              })
              throw error
            }
            let validated = input.outputSchema.safeParse(parsedJson)
            this.log("info", { event: "validation", requestId: input.requestId, taskType: input.taskType, provider: attempt.provider, model: attempt.candidate.model, jsonParseSucceeded: true, zodValidationSucceeded: validated.success, ...(validated.success ? {} : { zodIssuePaths: validated.error.issues.map((issue) => issue.path.join(".")).slice(0, 20) }) })
            if (!validated.success && input.repair && !repairAttempted) {
              repairAttempted = true
              const issuePaths = validated.error.issues.map((issue) => issue.path.join(".")).slice(0, 20)
              this.log("info", {
                event: "warning", requestId: input.requestId, taskType: input.taskType,
                provider: candidate.provider, model: candidate.model, repairAttempted: true,
                zodIssuePaths: issuePaths,
              })
              try {
                const repair = await this.executeProviderAttempt(candidate, {
                  ...input,
                  input: input.repair.buildInput(parsedJson, issuePaths),
                })
                attemptForLog = repair
                const repairedJson = repair.structuredOutput ?? this.parseResponseJson(repair.content ?? "")
                validated = input.outputSchema.safeParse(repairedJson)
                this.log("info", {
                  event: "validation", requestId: input.requestId, taskType: input.taskType,
                  provider: repair.provider, model: repair.candidate.model, jsonParseSucceeded: true,
                  zodValidationSucceeded: validated.success, repairAttempted: true,
                  ...(validated.success ? {} : { zodIssuePaths: validated.error.issues.map((issue) => issue.path.join(".")).slice(0, 20) }),
                })
                if (validated.success) Object.assign(attempt, repair)
              } catch (error) {
                throw normalizeAiError(error)
              }
            }
            if (!validated.success) {
              throw new AiRouterError("AI_SCHEMA_VALIDATION_FAILED")
            }
            if (input.domainValidator) {
              const issues = input.domainValidator.validate(validated.data)
              this.log("info", {
                event: "validation", requestId: input.requestId, taskType: input.taskType,
                provider: attempt.provider, model: attempt.candidate.model,
                jsonParseSucceeded: true, zodValidationSucceeded: true,
                domainValidationSucceeded: issues.length === 0,
                ...(issues.length ? { zodIssuePaths: [...issues].slice(0, 20) } : {}),
              })
              if (issues.length) throw new AiRouterError("AI_ROADMAP_GRAPH_INVALID")
            }

            const latencyMs = Math.max(0, this.now().getTime() - startedAt.getTime())
            const estimatedCostUsd = calculateEstimatedCostUsd(
              attempt.inputTokens,
              attempt.outputTokens,
              this.config.pricing.models[
                modelPricingKey(attempt.provider, attempt.candidate.model)
              ],
            )
            const result: AiRouterResult<TSchema> = {
              data: validated.data,
              provider: attempt.provider,
              model: attempt.actualModel ?? attempt.candidate.model,
              inputTokens: attempt.inputTokens,
              outputTokens: attempt.outputTokens,
              estimatedCostUsd,
              latencyMs,
              repairAttempted,
              requestId: input.requestId,
            }

            await this.record({
              ...this.requestLogBase(input, startedAt, attempt, repairAttempted),
              status: "success",
              estimatedCostUsd,
              latencyMs,
            })
            this.log("info", {
              event: "succeeded",
              requestId: input.requestId,
              taskType: input.taskType,
              provider: result.provider,
              model: result.model,
              latencyMs,
              repairAttempted,
            })
            return result
          } catch (error) {
            const normalized = normalizeAiError(error)
            attemptForLog = {
              ...attemptForLog,
              ...(normalized.actualModel === undefined ? {} : { actualModel: normalized.actualModel }),
              ...(normalized.finishReason === undefined ? {} : { finishReason: normalized.finishReason }),
              ...(normalized.providerStatus === undefined ? {} : { httpStatus: normalized.providerStatus }),
              ...(normalized.contentType === undefined ? {} : { contentType: normalized.contentType }),
              ...(normalized.contentLength === undefined ? {} : { contentLength: normalized.contentLength }),
            }
            if (normalized.actualModel !== undefined || normalized.finishReason !== undefined) {
              this.log("info", {
                event: "response", requestId: input.requestId, taskType: input.taskType,
                provider: attemptForLog.provider, model: attemptForLog.candidate.model,
                requestedModel: attemptForLog.candidate.model,
                ...(normalized.actualModel === undefined ? {} : { actualModel: normalized.actualModel }),
                ...(normalized.finishReason === undefined ? {} : { finishReason: normalized.finishReason }),
                ...(normalized.contentType === undefined ? {} : { contentType: normalized.contentType }),
                ...(normalized.contentLength === undefined ? {} : { contentLength: normalized.contentLength }),
                responseFormatUsed: activeInput.structuredOutput ? "json_schema" : "json_object",
                ...(activeInput.structuredOutput ? { schemaName: activeInput.structuredOutput.name } : {}),
                strictMode: Boolean(activeInput.structuredOutput?.strict),
                requireParameters: Boolean(activeInput.requireParameters),
              })
            }
            lastError = normalized
            if (normalized.code === "AI_OUTPUT_TRUNCATED" && input.compactRetryInput && !compactRetryUsed) {
              compactRetryUsed = true
              activeInput = input.compactRetryInput
              continue
            }
            if (!normalized.retryable) break
          }
        }
      }

      throw lastError ?? new AiRouterError("AI_PROVIDER_ERROR")
    } catch (error) {
      const normalized = normalizeAiError(error)
      try {
        await this.recordFailure(input, startedAt, attemptForLog, normalized, repairAttempted)
      } catch {
        // Usage logging is observability and must not replace the original learner error.
      }
      this.log("error", {
        event: "failed",
        requestId: input.requestId,
        taskType: input.taskType,
        provider: attemptForLog.provider,
        model: attemptForLog.candidate.model,
        latencyMs: Math.max(0, this.now().getTime() - startedAt.getTime()),
        errorCode: normalized.code,
        repairAttempted,
        ...(normalized.providerStatus === undefined
          ? {}
          : { providerStatus: normalized.providerStatus }),
      })
      throw normalized
    } finally {
      this.inFlightRequestIds.delete(input.requestId)
    }
  }

  private async assertRequestAllowed<TSchema extends z.ZodType>(
    input: AiRouterExecuteInput<TSchema>,
    now: Date,
  ) {
    if (!this.config.limits.enabled) throw new AiRouterError("AI_DISABLED")
    if (this.inFlightRequestIds.has(input.requestId)) {
      throw new AiRouterError("AI_DUPLICATE_REQUEST_ID")
    }
    this.inFlightRequestIds.add(input.requestId)
    if (await this.dependencies.usageStore.hasRequest(input.requestId)) {
      throw new AiRouterError("AI_DUPLICATE_REQUEST_ID")
    }

    const dayStart = utcDayStart(now)
    const [userUsage, globalUsage] = await Promise.all([
      this.dependencies.usageStore.getUserDailyUsage(input.userId, dayStart),
      this.dependencies.usageStore.getGlobalDailyUsage(dayStart),
    ])

    if (userUsage.requestCount >= this.config.limits.maxUserRequestsPerDay) {
      throw new AiRouterError("AI_USER_DAILY_REQUEST_LIMIT")
    }
    if (
      globalUsage.estimatedCostUsd + this.config.limits.maxEstimatedRequestCostUsd >
      this.config.limits.maxGlobalDailyBudgetUsd
    ) {
      throw new AiRouterError("AI_GLOBAL_DAILY_BUDGET_EXCEEDED")
    }
  }

  private async executeProviderAttempt<TSchema extends z.ZodType>(
    candidate: AiRouteCandidate,
    input: AiRouterExecuteInput<TSchema>,
  ): Promise<ProviderAttempt & { content?: string; structuredOutput?: unknown }> {
    const provider = this.providers.get(candidate.provider)
    if (!provider) throw new AiRouterError("AI_PROVIDER_UNAVAILABLE")

    const response = await withTimeout(
      (signal) =>
        provider.complete({
          model: candidate.model,
          input: input.input,
          maxOutputTokens: input.input.maxOutputTokens ?? this.config.limits.maxOutputTokens,
          signal,
        }),
      this.config.limits.timeoutMs,
    )
    const inputTokens = response.usage?.inputTokens ?? 0
    const outputTokens = response.usage?.outputTokens ?? 0
    if (outputTokens > (input.input.maxOutputTokens ?? this.config.limits.maxOutputTokens)) {
      throw new AiRouterError("AI_RESPONSE_TOKEN_LIMIT")
    }

    return {
      candidate,
      provider: provider.name,
      inputTokens,
      outputTokens,
      ...(response.content === undefined ? {} : { content: response.content }),
      ...(response.structuredOutput === undefined ? {} : { structuredOutput: response.structuredOutput }),
      ...(response.actualModel === undefined ? {} : { actualModel: response.actualModel }),
      ...(response.finishReason === undefined ? {} : { finishReason: response.finishReason }),
      ...(response.httpStatus === undefined ? {} : { httpStatus: response.httpStatus }),
      contentType: response.contentType,
      contentLength: response.contentLength,
      responseFormatUsed: response.responseFormatUsed,
      strictMode: response.strictMode,
      requireParameters: response.requireParameters,
    }
  }

  private parseResponseJson(content: string): unknown {
    try {
      return JSON.parse(cleanJsonContent(content)) as unknown
    } catch {
      throw new AiRouterError("AI_INVALID_JSON")
    }
  }

  private initialAttempt(taskType: keyof AiRouterConfig["routingRules"]): ProviderAttempt {
    const candidate = this.config.routingRules[taskType].primary
    return { candidate, provider: candidate.provider, inputTokens: 0, outputTokens: 0 }
  }

  private requestLogBase<TSchema extends z.ZodType>(
    input: AiRouterExecuteInput<TSchema>,
    startedAt: Date,
    attempt: ProviderAttempt,
    repairAttempted = false,
  ): Omit<AiRequestLog, "status" | "estimatedCostUsd" | "latencyMs" | "errorCode"> {
    return {
      requestId: input.requestId,
      userId: input.userId,
      ...(input.projectId ? { projectId: input.projectId } : {}),
      taskType: input.taskType,
      provider: attempt.provider,
      model: attempt.candidate.model,
      requestedModel: attempt.candidate.model,
      ...(attempt.actualModel === undefined ? {} : { actualModel: attempt.actualModel }),
      ...(attempt.finishReason === undefined ? {} : { finishReason: attempt.finishReason }),
      ...(attempt.httpStatus === undefined ? {} : { httpStatus: attempt.httpStatus }),
      ...(input.schemaVersion ? { schemaVersion: input.schemaVersion } : {}),
      ...(input.promptVersion ? { promptVersion: input.promptVersion } : {}),
      repairAttempted,
      inputTokens: attempt.inputTokens,
      outputTokens: attempt.outputTokens,
      pricingVersion: this.config.pricing.pricingVersion,
      createdAt: startedAt,
      completedAt: this.now(),
    }
  }

  private async recordFailure<TSchema extends z.ZodType>(
    input: AiRouterExecuteInput<TSchema>,
    startedAt: Date,
    attempt: ProviderAttempt,
    error: AiRouterError,
    repairAttempted: boolean,
  ) {
    if (error.code === "AI_DUPLICATE_REQUEST_ID") return

    await this.record({
      ...this.requestLogBase(input, startedAt, attempt, repairAttempted),
      status: "error",
      estimatedCostUsd: 0,
      latencyMs: Math.max(0, this.now().getTime() - startedAt.getTime()),
      errorCode: error.code,
    })
  }

  private async record(request: AiRequestLog) {
    try {
      await this.dependencies.usageStore.record(request)
    } catch {
      throw new AiRouterError("AI_USAGE_LOG_FAILED")
    }
  }

  private log(level: "info" | "error", entry: AiOperationLogEntry) {
    try {
      this.dependencies.logger?.[level]({
        ...entry,
        ...(process.env.VERCEL_GIT_COMMIT_SHA
          ? { deploymentCommitSha: process.env.VERCEL_GIT_COMMIT_SHA }
          : {}),
      })
    } catch {
      // Observability must never affect a learner request.
    }
  }
}

function cleanJsonContent(value: string) {
  const trimmed = value.replace(/^\uFEFF/u, "").trim()
  const fenced = trimmed.match(/^```json\s*([\s\S]*?)\s*```$/iu)
  if (fenced?.[1]) return fenced[1].trim()
  const first = trimmed.indexOf("{")
  const last = trimmed.lastIndexOf("}")
  if (first > 0 && last > first && trimmed.indexOf("{", first + 1) === -1) return trimmed.slice(first, last + 1)
  return trimmed
}

function utcDayStart(now: Date) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
}

function withTimeout<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
): Promise<T> {
  const controller = new AbortController()

  return new Promise<T>((resolve, reject) => {
    const timeout = setTimeout(() => {
      controller.abort()
      reject(new AiRouterError("AI_TIMEOUT", { retryable: true }))
    }, timeoutMs)

    operation(controller.signal).then(
      (value) => {
        clearTimeout(timeout)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timeout)
        reject(error instanceof Error ? error : new Error("Provider operation failed."))
      },
    )
  })
}
