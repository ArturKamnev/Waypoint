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

      for (const candidate of candidates) {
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
            const attempt = await this.executeProviderAttempt(candidate, input)
            attemptForLog = attempt
            const parsedJson = this.parseResponseJson(attempt.content)
            const validated = input.outputSchema.safeParse(parsedJson)
            if (!validated.success) throw new AiRouterError("AI_INVALID_OUTPUT")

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
              model: attempt.candidate.model,
              inputTokens: attempt.inputTokens,
              outputTokens: attempt.outputTokens,
              estimatedCostUsd,
              latencyMs,
              requestId: input.requestId,
            }

            await this.record({
              ...this.requestLogBase(input, startedAt, attempt),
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
            })
            return result
          } catch (error) {
            const normalized = normalizeAiError(error)
            lastError = normalized
            if (!normalized.retryable) break
          }
        }
      }

      throw lastError ?? new AiRouterError("AI_PROVIDER_ERROR")
    } catch (error) {
      let normalized = normalizeAiError(error)
      try {
        await this.recordFailure(input, startedAt, attemptForLog, normalized)
      } catch (recordError) {
        normalized = normalizeAiError(recordError)
      }
      this.log("error", {
        event: "failed",
        requestId: input.requestId,
        taskType: input.taskType,
        provider: attemptForLog.provider,
        model: attemptForLog.candidate.model,
        latencyMs: Math.max(0, this.now().getTime() - startedAt.getTime()),
        errorCode: normalized.code,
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
  ): Promise<ProviderAttempt & { content: string }> {
    const provider = this.providers.get(candidate.provider)
    if (!provider) throw new AiRouterError("AI_PROVIDER_UNAVAILABLE")

    const response = await withTimeout(
      (signal) =>
        provider.complete({
          model: candidate.model,
          input: input.input,
          maxOutputTokens: this.config.limits.maxOutputTokens,
          signal,
        }),
      this.config.limits.timeoutMs,
    )
    const inputTokens = response.usage?.inputTokens ?? 0
    const outputTokens = response.usage?.outputTokens ?? 0
    if (outputTokens > this.config.limits.maxOutputTokens) {
      throw new AiRouterError("AI_RESPONSE_TOKEN_LIMIT")
    }

    return {
      candidate,
      provider: provider.name,
      inputTokens,
      outputTokens,
      content: response.content,
    }
  }

  private parseResponseJson(content: string): unknown {
    try {
      return JSON.parse(content) as unknown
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
  ): Omit<AiRequestLog, "status" | "estimatedCostUsd" | "latencyMs" | "errorCode"> {
    return {
      requestId: input.requestId,
      userId: input.userId,
      ...(input.projectId ? { projectId: input.projectId } : {}),
      taskType: input.taskType,
      provider: attempt.provider,
      model: attempt.candidate.model,
      inputTokens: attempt.inputTokens,
      outputTokens: attempt.outputTokens,
      pricingVersion: this.config.pricing.pricingVersion,
      createdAt: startedAt,
    }
  }

  private async recordFailure<TSchema extends z.ZodType>(
    input: AiRouterExecuteInput<TSchema>,
    startedAt: Date,
    attempt: ProviderAttempt,
    error: AiRouterError,
  ) {
    if (error.code === "AI_DUPLICATE_REQUEST_ID") return

    await this.record({
      ...this.requestLogBase(input, startedAt, attempt),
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
      this.dependencies.logger?.[level](entry)
    } catch {
      // Observability must never affect a learner request.
    }
  }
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
