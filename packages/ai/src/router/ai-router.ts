import type { z } from "zod"

import { AiRouterError, normalizeAiError } from "../errors/ai-error"
import { normalizeAiModelCapabilities, type AiModelCapability } from "../capabilities"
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
  private static readonly circuitFailures = new Map<string, number[]>()
  private static readonly circuitOpenUntil = new Map<string, number>()
  /** A schema mismatch is deterministic for a catalogue revision, not a transient provider fault. */
  private static readonly capabilityRejectedUntil = new Map<string, number>()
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
      const candidates = [rule.primary, ...(rule.fallback ? [rule.fallback] : []), ...(rule.fallbacks ?? [])].slice(0, 3)
      let lastError: AiRouterError | undefined
      let compactRetryUsed = false
      let providerCalls = 0
      let attemptSequence = 0

      for (const [candidateIndex, candidate] of candidates.entries()) {
        let activeInput = input.input.structuredOutput
          ? { ...input.input, requireParameters: true, responseHealing: true }
          : input.input
        for (let retry = 0; retry < 1; retry += 1) {
          let attemptStartedAt = this.now()
          try {
            if (providerCalls >= 4) break
            if (this.isCapabilityRejected(candidate)) {
              lastError = new AiRouterError("AI_MODEL_CAPABILITY_MISMATCH")
              this.log("info", {
                event: "ai_attempt_rejected_by_capability", requestId: input.requestId, taskType: input.taskType,
                provider: candidate.provider, model: candidate.model, attempt: ++attemptSequence,
                errorCode: lastError.code, normalizedErrorCode: lastError.code, latencyMs: 0,
                willTryNextModel: candidateIndex < candidates.length - 1,
                ...this.capabilityDiagnostics(input.taskType, candidate, "capability_circuit_open"),
              })
              break
            }
            if (this.config.limits.circuitBreakerEnabled && this.isCircuitOpen(candidate)) {
              lastError = new AiRouterError("AI_PROVIDER_UNAVAILABLE")
              this.log("info", {
                event: "ai_attempt_failed", requestId: input.requestId, taskType: input.taskType,
                provider: candidate.provider, model: candidate.model, attempt: ++attemptSequence,
                normalizedErrorCode: lastError.code, latencyMs: 0,
                willTryNextModel: candidateIndex < candidates.length - 1,
              })
              break
            }
            attemptForLog = {
              candidate,
              provider: candidate.provider,
              inputTokens: 0,
              outputTokens: 0,
            }
            attemptStartedAt = this.now()
            this.log("info", {
              event: "ai_attempt_started",
              requestId: input.requestId,
              taskType: input.taskType,
              provider: candidate.provider,
              model: candidate.model,
              attempt: ++attemptSequence,
            })
            const provider = this.providers.get(candidate.provider)
            if (activeInput.structuredOutput && !(await this.supportsStructuredOutput(provider, candidate, activeInput))) {
              lastError = new AiRouterError("AI_MODEL_CAPABILITY_MISMATCH")
              this.recordCapabilityMismatch(candidate)
              this.log("info", {
                event: "ai_attempt_rejected_by_capability", requestId: input.requestId, taskType: input.taskType,
                provider: candidate.provider, model: candidate.model, attempt: attemptSequence,
                errorCode: "AI_MODEL_CAPABILITY_MISMATCH", normalizedErrorCode: "AI_MODEL_CAPABILITY_MISMATCH",
                latencyMs: Math.max(0, this.now().getTime() - attemptStartedAt.getTime()),
                willTryNextModel: candidateIndex < candidates.length - 1,
                ...this.capabilityDiagnostics(input.taskType, candidate, this.capabilityRejectionReason(candidate)),
              })
              break
            }
            providerCalls += 1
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
              if (!input.repair || repairAttempted || providerCalls >= 4) throw error
              repairAttempted = true
              providerCalls += 1
              this.log("info", {
                event: "ai_attempt_started", requestId: input.requestId, taskType: input.taskType,
                provider: candidate.provider, model: candidate.model, attempt: ++attemptSequence,
                repairAttempted: true,
              })
              const repair = await this.executeProviderAttempt(candidate, {
                ...input,
                input: { ...input.repair.buildInput(attempt.content ?? "", ["json"]), requireParameters: true, responseHealing: true },
              })
              attemptForLog = repair
              parsedJson = repair.structuredOutput ?? this.parseResponseJson(repair.content ?? "")
              Object.assign(attempt, repair)
            }
            let validated = input.outputSchema.safeParse(parsedJson)
            this.log("info", {
              event: "validation", requestId: input.requestId, taskType: input.taskType,
              provider: attempt.provider, model: attempt.candidate.model,
              jsonParseSucceeded: true, zodValidationSucceeded: validated.success,
              ...(validated.success ? {} : {
                zodIssuePaths: validated.error.issues.map((issue) => issue.path.join(".")).slice(0, 20),
                zodIssueCodes: validated.error.issues.map((issue) => issue.code).slice(0, 20),
                ...(input.validationDiagnostics ? input.validationDiagnostics(parsedJson) : {}),
              }),
            })
            if (!validated.success && input.repair && !repairAttempted) {
              repairAttempted = true
              const issuePaths = validated.error.issues.map((issue) => issue.path.join(".")).slice(0, 20)
              this.log("info", {
                event: "warning", requestId: input.requestId, taskType: input.taskType,
                provider: candidate.provider, model: candidate.model, repairAttempted: true,
                zodIssuePaths: issuePaths,
              })
              try {
                if (providerCalls >= 4) throw new AiRouterError("AI_SCHEMA_VALIDATION_FAILED")
                providerCalls += 1
                this.log("info", {
                  event: "ai_attempt_started", requestId: input.requestId, taskType: input.taskType,
                  provider: candidate.provider, model: candidate.model, attempt: ++attemptSequence,
                  repairAttempted: true,
                })
                const repair = await this.executeProviderAttempt(candidate, {
                  ...input,
                  input: { ...input.repair.buildInput(parsedJson, issuePaths), requireParameters: true, responseHealing: true },
                })
                attemptForLog = repair
                const repairedJson = repair.structuredOutput ?? this.parseResponseJson(repair.content ?? "")
                validated = input.outputSchema.safeParse(repairedJson)
                this.log("info", {
                  event: "validation", requestId: input.requestId, taskType: input.taskType,
                  provider: repair.provider, model: repair.candidate.model, jsonParseSucceeded: true,
                  zodValidationSucceeded: validated.success, repairAttempted: true,
                  ...(validated.success ? {} : {
                    zodIssuePaths: validated.error.issues.map((issue) => issue.path.join(".")).slice(0, 20),
                    zodIssueCodes: validated.error.issues.map((issue) => issue.code).slice(0, 20),
                    ...(input.validationDiagnostics ? input.validationDiagnostics(repairedJson) : {}),
                  }),
                })
                if (validated.success) Object.assign(attempt, repair)
              } catch (error) {
                throw normalizeAiError(error)
              }
            }
            if (!validated.success) {
              throw new AiRouterError("AI_SCHEMA_VALIDATION_FAILED")
            }
            if (input.languageValidator && !input.languageValidator(validated.data)) {
              if (repairAttempted || providerCalls >= 4) throw new AiRouterError("AI_INVALID_OUTPUT")
              repairAttempted = true
              this.log("info", {
                event: "warning", requestId: input.requestId, taskType: input.taskType,
                provider: candidate.provider, model: candidate.model, repairAttempted: true,
                errorCode: "AI_INVALID_OUTPUT",
              })
              providerCalls += 1
              this.log("info", {
                event: "ai_attempt_started", requestId: input.requestId, taskType: input.taskType,
                provider: candidate.provider, model: candidate.model, attempt: ++attemptSequence,
                repairAttempted: true,
              })
              const languageRepair = await this.executeProviderAttempt(candidate, {
                ...input,
                input: buildLanguageRepairInput(activeInput, parsedJson),
              })
              attemptForLog = languageRepair
              const languageJson = languageRepair.structuredOutput ?? this.parseResponseJson(languageRepair.content ?? "")
              validated = input.outputSchema.safeParse(languageJson)
              if (!validated.success || !input.languageValidator(validated.data)) {
                throw new AiRouterError("AI_INVALID_OUTPUT")
              }
              Object.assign(attempt, languageRepair)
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
              if (issues.length) throw new AiRouterError("AI_DOMAIN_VALIDATION_FAILED")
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
            this.log("info", {
              event: "ai_attempt_succeeded", requestId: input.requestId, taskType: input.taskType,
              provider: result.provider, model: result.model, attempt: attemptSequence,
              latencyMs: Math.max(0, this.now().getTime() - attemptStartedAt.getTime()),
              repairAttempted,
            })
            if (this.config.limits.circuitBreakerEnabled) this.recordCircuitSuccess(attempt.candidate)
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
            if (normalized.code === "AI_PROVIDER_UNSUPPORTED_SCHEMA") {
              this.recordCapabilityMismatch(candidate)
            }
            if (this.config.limits.circuitBreakerEnabled) this.recordCircuitFailure(candidate, normalized)
            this.log("info", {
              event: "ai_attempt_failed", requestId: input.requestId, taskType: input.taskType,
              provider: candidate.provider, model: candidate.model, attempt: attemptSequence,
              ...(normalized.providerStatus === undefined ? {} : { providerStatus: normalized.providerStatus }),
              ...(normalized.providerStatus === undefined ? {} : { httpStatus: normalized.providerStatus }),
              ...(normalized.openRouterErrorCode === undefined ? {} : { openRouterErrorCode: normalized.openRouterErrorCode }),
              normalizedErrorCode: normalized.code, errorCode: normalized.code,
              ...(normalized.finishReason === undefined ? {} : { finishReason: normalized.finishReason }),
              latencyMs: Math.max(0, this.now().getTime() - attemptStartedAt.getTime()),
              willTryNextModel: candidateIndex < candidates.length - 1,
            })
            if (normalized.code === "AI_OUTPUT_TRUNCATED" && input.compactRetryInput && !compactRetryUsed) {
              compactRetryUsed = true
              activeInput = input.compactRetryInput
              continue
            }
            if (
              normalized.code === "AI_PROVIDER_UNAUTHORIZED" ||
              normalized.code === "AI_PROVIDER_AUTHENTICATION" ||
              normalized.code === "AI_PROVIDER_PAYMENT_REQUIRED"
            ) {
              throw normalized
            }
            if (
              !normalized.retryable &&
              ![
                "AI_SCHEMA_VALIDATION_FAILED",
                "AI_DOMAIN_VALIDATION_FAILED",
                "AI_INVALID_JSON",
                "AI_INVALID_OUTPUT",
              ].includes(normalized.code)
            )
              break
            if (retry === 0) await shortBackoff()
          }
        }
      }

      throw candidates.length > 1
        ? new AiRouterError("AI_ALL_MODELS_FAILED", { retryable: true })
        : lastError ?? new AiRouterError("AI_PROVIDER_ERROR")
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
    if (!provider) throw new AiRouterError("AI_PROVIDER_NOT_CONFIGURED")

    const response = await withTimeout(
      (signal) =>
        provider.complete({
          model: candidate.model,
          input: input.input,
          maxOutputTokens: input.input.maxOutputTokens ?? this.config.limits.maxOutputTokens,
          signal,
        }),
      this.config.limits.taskTimeoutMs?.[input.taskType] ?? this.config.limits.timeoutMs,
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

  private async supportsStructuredOutput(
    provider: AiProvider | undefined,
    candidate: AiRouteCandidate,
    taskInput: AiRouterExecuteInput<z.ZodType>["input"],
  ) {
    if (!provider) return false
    const required = this.requiredCapabilities(taskInput)
    if (candidate.registeredCapabilities) {
      const registered = new Set(normalizeAiModelCapabilities(candidate.registeredCapabilities))
      return Boolean(
        candidate.supportsStructuredOutput &&
          candidate.healthStatus === "healthy" &&
          candidate.usageScope === "production" &&
          required.every((capability) => registered.has(capability)),
      )
    }
    // This endpoint returned OpenRouter schema errors in production and is text-only by policy.
    if (candidate.model === "tencent/hunyuan-a13b-instruct:free") return false
    const signal = new AbortController().signal
    if (provider.getModelCapabilities) {
      const capabilities = await provider.getModelCapabilities(candidate.model, signal)
      return Boolean(
        capabilities?.id === candidate.model &&
          capabilities.structuredOutputs &&
          capabilities.jsonSchema &&
          (!taskInput.requireParameters || capabilities.requireParameters) &&
          (this.config.reliabilityMode !== "free_alpha" ||
            (capabilities.promptPrice === 0 && capabilities.completionPrice === 0 &&
              (!capabilities.expirationDate || Date.parse(capabilities.expirationDate) > this.now().getTime()))) &&
          (capabilities.maxOutputTokens === undefined ||
            (taskInput.maxOutputTokens ?? this.config.limits.maxOutputTokens) <= capabilities.maxOutputTokens),
      )
    }
    return provider.isStructuredOutputModelAvailable
      ? provider.isStructuredOutputModelAvailable(candidate.model, signal)
      // Test-only providers are deliberately in-process and have no external catalogue.
      // All production providers registered by the server factory implement a capability check.
      : true
  }

  private requiredCapabilities(taskInput: AiRouterExecuteInput<z.ZodType>["input"]): AiModelCapability[] {
    return taskInput.structuredOutput
      ? ["text", "structured_output", "production_allowed"]
      : ["text", "production_allowed"]
  }

  private capabilityRejectionReason(candidate: AiRouteCandidate) {
    if (!candidate.registeredCapabilities) return "provider_catalogue_rejected"
    if (!candidate.supportsStructuredOutput) return "registry_structured_output_disabled"
    if (candidate.healthStatus !== "healthy") return "registry_model_not_healthy"
    if (candidate.usageScope !== "production") return "registry_usage_scope_not_production"
    return "registry_missing_required_capability"
  }

  private capabilityDiagnostics(taskType: string, candidate: AiRouteCandidate, rejectionReason: string) {
    return {
      capabilityTaskType: taskType,
      modelId: candidate.model,
      ...(candidate.modelDatabaseId ? { modelDatabaseId: candidate.modelDatabaseId } : {}),
      requiredCapabilities: this.requiredCapabilities({ structuredOutput: { name: "diagnostic", schema: {}, strict: true }, messages: [] }),
      registeredCapabilities: candidate.registeredCapabilities ?? [],
      supportsStructuredOutput: candidate.supportsStructuredOutput ?? false,
      modelHealthStatus: candidate.healthStatus ?? "unknown",
      usageScope: candidate.usageScope ?? "unknown",
      structuredModelPool: this.config.structuredModelPool?.map((item) => item.model) ?? [],
      rejectionReason,
      configVersion: this.config.configVersion ?? "environment",
    }
  }

  private circuitKey(candidate: AiRouteCandidate) {
    return `${candidate.provider}:${candidate.model}`
  }

  private isCircuitOpen(candidate: AiRouteCandidate) {
    const key = this.circuitKey(candidate)
    const openUntil = Math.max(
      AiRouter.circuitOpenUntil.get(key) ?? 0,
      AiRouter.capabilityRejectedUntil.get(key) ?? 0,
    )
    return openUntil > this.now().getTime()
  }

  private isCapabilityRejected(candidate: AiRouteCandidate) {
    return (AiRouter.capabilityRejectedUntil.get(this.circuitKey(candidate)) ?? 0) > this.now().getTime()
  }

  private recordCapabilityMismatch(candidate: AiRouteCandidate) {
    // OpenRouter catalogue is cached for fifteen minutes; do not retry this exact endpoint before refresh.
    AiRouter.capabilityRejectedUntil.set(this.circuitKey(candidate), this.now().getTime() + 15 * 60_000)
  }

  private recordCircuitSuccess(candidate: AiRouteCandidate) {
    AiRouter.circuitFailures.delete(this.circuitKey(candidate))
    AiRouter.circuitOpenUntil.delete(this.circuitKey(candidate))
  }

  private recordCircuitFailure(candidate: AiRouteCandidate, error: AiRouterError) {
    if (![
      "AI_TIMEOUT", "AI_PROVIDER_UNAVAILABLE",
    ].includes(error.code)) return
    const key = this.circuitKey(candidate)
    const now = this.now().getTime()
    const failures = [...(AiRouter.circuitFailures.get(key) ?? []), now].filter(
      (timestamp) => timestamp >= now - 10 * 60_000,
    )
    AiRouter.circuitFailures.set(key, failures)
    if (failures.length >= 3) AiRouter.circuitOpenUntil.set(key, now + 15 * 60_000)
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

function buildLanguageRepairInput(input: AiRouterExecuteInput<z.ZodType>["input"], invalidOutput: unknown) {
  return {
    messages: [
      {
        role: "system" as const,
        content: "Верни только исправленный JSON по исходной схеме. Все объяснения, заголовки и описания должны быть только на русском языке. Не меняй структуру и не добавляй поля.",
      },
      { role: "user" as const, content: JSON.stringify(invalidOutput) },
    ],
    ...(input.structuredOutput ? { structuredOutput: input.structuredOutput } : {}),
    ...(input.requireParameters === undefined ? {} : { requireParameters: input.requireParameters }),
    ...(input.maxOutputTokens === undefined ? {} : { maxOutputTokens: input.maxOutputTokens }),
  }
}

function shortBackoff() {
  return new Promise<void>((resolve) => setTimeout(resolve, 250))
}
