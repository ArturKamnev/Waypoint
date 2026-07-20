import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database, Evaluation, EvaluationRun, Json } from "../types"

const evaluationColumns =
  "id, submission_id, primary_run_id, secondary_run_id, final_status, final_score, final_feedback, unlock_applied, review_reason, created_at, updated_at" as const
const runColumns =
  "id, submission_id, user_id, evaluator_type, provider, model, status, criteria_results, tool_results, score, confidence, feedback, requires_secondary_review, ai_request_id, content_locale, created_at" as const

export async function getEvaluationForSubmission(
  client: SupabaseClient<Database>,
  submissionId: string,
) {
  return client
    .from("evaluations")
    .select(evaluationColumns)
    .eq("submission_id", submissionId)
    .maybeSingle<Evaluation>()
}

export async function getObjectiveEvaluationConfigFromServer(
  client: SupabaseClient<Database>,
  taskId: string,
) {
  return client
    .from("practice_task_evaluation_configs")
    .select("objective_config")
    .eq("practice_task_id", taskId)
    .maybeSingle<{ objective_config: Json }>()
}

export async function saveObjectiveEvaluationConfigFromServer(
  client: SupabaseClient<Database>,
  taskId: string,
  config: Json,
) {
  return client
    .from("practice_task_evaluation_configs")
    .upsert(
      { practice_task_id: taskId, objective_config: config },
      { onConflict: "practice_task_id" },
    )
}

export async function createEvaluationRunFromServer(
  client: SupabaseClient<Database>,
  input: {
    submissionId: string
    userId: string
    evaluatorType: "primary" | "secondary" | "objective_tool"
    provider: string
    model: string
    status: string
    criteriaResults: Json
    toolResults: Json | null
    score: number
    confidence: number
    feedback: Json
    requiresSecondaryReview: boolean
    aiRequestId: string | null
    contentLocale: "ru" | "en"
  },
) {
  return client
    .from("evaluation_runs")
    .insert({
      submission_id: input.submissionId,
      user_id: input.userId,
      evaluator_type: input.evaluatorType,
      provider: input.provider,
      model: input.model,
      status: input.status,
      criteria_results: input.criteriaResults,
      tool_results: input.toolResults,
      score: input.score,
      confidence: input.confidence,
      feedback: input.feedback,
      requires_secondary_review: input.requiresSecondaryReview,
      ai_request_id: input.aiRequestId,
      content_locale: input.contentLocale,
    })
    .select(runColumns)
    .single<EvaluationRun>()
}

export async function createEvaluationFromServer(
  client: SupabaseClient<Database>,
  input: {
    submissionId: string
    primaryRunId: string
    secondaryRunId: string | null
    finalStatus: string
    finalScore: number
    finalFeedback: Json
    reviewReason: string | null
  },
) {
  return client
    .from("evaluations")
    .insert({
      submission_id: input.submissionId,
      primary_run_id: input.primaryRunId,
      secondary_run_id: input.secondaryRunId,
      final_status: input.finalStatus,
      final_score: input.finalScore,
      final_feedback: input.finalFeedback,
      review_reason: input.reviewReason,
    })
    .select(evaluationColumns)
    .single<Evaluation>()
}

export async function markSubmissionEvaluationStateFromServer(
  client: SupabaseClient<Database>,
  submissionId: string,
  status: "evaluating" | "evaluated" | "evaluation_failed",
) {
  return client.from("practice_submissions").update({ status }).eq("id", submissionId)
}

/** Atomically claims a submitted answer so a double click cannot start two evaluators. */
export async function claimSubmissionEvaluationFromServer(
  client: SupabaseClient<Database>,
  submissionId: string,
) {
  return client.rpc("claim_practice_submission_evaluation", { target_submission_id: submissionId })
}

export async function applyEvaluationUnlockFromServer(
  client: SupabaseClient<Database>,
  evaluationId: string,
) {
  return client.rpc("apply_evaluation_unlock", { target_evaluation_id: evaluationId })
}
