import type { AiErrorCode } from "../errors/ai-error"
import type { AiProviderName, AiTaskType } from "../router/types"

export interface AiOperationLogEntry {
  event: "started" | "attempt" | "response" | "validation" | "succeeded" | "failed" | "warning"
  requestId: string
  taskType: AiTaskType
  provider: AiProviderName
  model: string
  attempt?: number
  latencyMs?: number
  errorCode?: AiErrorCode
  providerStatus?: number
  requestedModel?: string
  actualModel?: string
  finishReason?: string | null
  contentType?: "string" | "array" | "null" | "object"
  contentLength?: number
  responseFormatUsed?: "json_object" | "json_schema"
  schemaName?: string
  strictMode?: boolean
  requireParameters?: boolean
  deploymentCommitSha?: string
  jsonParseSucceeded?: boolean
  zodValidationSucceeded?: boolean
  zodIssuePaths?: string[]
  domainValidationSucceeded?: boolean
  repairAttempted?: boolean
}

export interface AiOperationLogger {
  info(entry: AiOperationLogEntry): void
  error(entry: AiOperationLogEntry): void
}

/** Emits metadata-only records to the server runtime. Prompts, responses, and credentials are excluded. */
export function createConsoleAiOperationLogger(): AiOperationLogger {
  return {
    info(entry) {
      console.info("learn2future.ai", entry)
    },
    error(entry) {
      console.error("learn2future.ai", entry)
    },
  }
}
