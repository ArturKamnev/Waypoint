import type { AiErrorCode } from "../errors/ai-error"
import type { AiProviderName, AiTaskType } from "../router/types"

export interface AiOperationLogEntry {
  event: "started" | "attempt" | "succeeded" | "failed"
  requestId: string
  taskType: AiTaskType
  provider: AiProviderName
  model: string
  attempt?: number
  latencyMs?: number
  errorCode?: AiErrorCode
  providerStatus?: number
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
