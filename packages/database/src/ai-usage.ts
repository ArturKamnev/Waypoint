import "server-only"

import type { AiUsageStore, AiUsageSummary } from "@learn2future/ai/server"
import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "./types"

const usageColumns = "estimated_cost_usd" as const

/**
 * Trusted persistence adapter for AI Router. It intentionally has no browser export and does not
 * retain prompts or model responses.
 */
export function createSupabaseAiUsageStore(client: SupabaseClient<Database>): AiUsageStore {
  return {
    async hasRequest(requestId) {
      const { data, error } = await client
        .from("ai_requests")
        .select("id")
        .eq("request_id", requestId)
        .maybeSingle()
      if (error) throw error
      return data !== null
    },

    async getUserDailyUsage(userId, dayStart) {
      const { data, error } = await client
        .from("ai_requests")
        .select(usageColumns)
        .eq("user_id", userId)
        .gte("created_at", dayStart.toISOString())
      if (error) throw error
      return summarizeUsage(data)
    },

    async getGlobalDailyUsage(dayStart) {
      const { data, error } = await client
        .from("ai_requests")
        .select(usageColumns)
        .gte("created_at", dayStart.toISOString())
      if (error) throw error
      return summarizeUsage(data)
    },

    async record(request) {
      const { error } = await client.from("ai_requests").insert({
        request_id: request.requestId,
        user_id: request.userId,
        project_id: request.projectId ?? null,
        task_type: request.taskType,
        provider: request.provider,
        model: request.model,
        requested_model: request.requestedModel,
        actual_model: request.actualModel ?? null,
        finish_reason: request.finishReason ?? null,
        http_status: request.httpStatus ?? null,
        schema_version: request.schemaVersion ?? null,
        prompt_version: request.promptVersion ?? null,
        repair_attempted: request.repairAttempted,
        status: request.status,
        input_tokens: request.inputTokens,
        output_tokens: request.outputTokens,
        estimated_cost_usd: request.estimatedCostUsd,
        latency_ms: request.latencyMs,
        error_code: request.errorCode ?? null,
        pricing_version: request.pricingVersion,
        created_at: request.createdAt.toISOString(),
        completed_at: request.completedAt.toISOString(),
      })
      if (error) throw error
    },
  }
}

function summarizeUsage(rows: readonly { estimated_cost_usd: number }[]): AiUsageSummary {
  return {
    requestCount: rows.length,
    estimatedCostUsd: rows.reduce((total, row) => total + row.estimated_cost_usd, 0),
  }
}
