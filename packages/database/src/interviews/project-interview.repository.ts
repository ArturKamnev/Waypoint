import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database, Json, ProjectInterview } from "../types"

const interviewColumns =
  "id, project_id, user_id, status, validator_result, questions, answers, learning_profile, content_locale, prompt_version, generation_request_id, generation_started_at, generation_completed_at, failure_code, attempt_count, actual_model, created_at, updated_at, completed_at" as const

export type ProjectInterviewStatus = "pending" | "questions_ready" | "completed" | "failed"

export interface CreateProjectInterviewInput {
  projectId: string
  userId: string
  promptVersion: string
}

export interface TrustedProjectInterviewUpdate {
  answers?: Json
  status: ProjectInterviewStatus
  validatorResult?: Json
  questions?: Json
  learningProfile?: Json
  completedAt?: string | null
  generationRequestId?: string | null
  generationStartedAt?: string | null
  generationCompletedAt?: string | null
  failureCode?: string | null
  attemptCount?: number
  actualModel?: string | null
  contentLocale?: "ru" | "en"
}

export async function getProjectInterview(
  client: SupabaseClient<Database>,
  userId: string,
  projectId: string,
) {
  return client
    .from("project_interviews")
    .select(interviewColumns)
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<ProjectInterview>()
}

export async function createProjectInterview(
  client: SupabaseClient<Database>,
  input: CreateProjectInterviewInput,
) {
  return client
    .from("project_interviews")
    .insert({
      project_id: input.projectId,
      user_id: input.userId,
      prompt_version: input.promptVersion,
      status: "pending",
    })
    .select(interviewColumns)
    .single<ProjectInterview>()
}

export async function updateProjectInterviewFromServer(
  client: SupabaseClient<Database>,
  interviewId: string,
  input: TrustedProjectInterviewUpdate,
) {
  return client
    .from("project_interviews")
    .update({
      status: input.status,
      ...(input.answers === undefined ? {} : { answers: input.answers }),
      ...(input.validatorResult === undefined ? {} : { validator_result: input.validatorResult }),
      ...(input.questions === undefined ? {} : { questions: input.questions }),
      ...(input.learningProfile === undefined ? {} : { learning_profile: input.learningProfile }),
      ...(input.completedAt === undefined ? {} : { completed_at: input.completedAt }),
      ...(input.generationRequestId === undefined
        ? {}
        : { generation_request_id: input.generationRequestId }),
      ...(input.generationStartedAt === undefined
        ? {}
        : { generation_started_at: input.generationStartedAt }),
      ...(input.generationCompletedAt === undefined
        ? {}
        : { generation_completed_at: input.generationCompletedAt }),
      ...(input.failureCode === undefined ? {} : { failure_code: input.failureCode }),
      ...(input.attemptCount === undefined ? {} : { attempt_count: input.attemptCount }),
      ...(input.actualModel === undefined ? {} : { actual_model: input.actualModel }),
      ...(input.contentLocale === undefined ? {} : { content_locale: input.contentLocale }),
    })
    .eq("id", interviewId)
    .select(interviewColumns)
    .single<ProjectInterview>()
}

export async function saveProjectInterviewAnswers(
  client: SupabaseClient<Database>,
  userId: string,
  projectId: string,
  interviewId: string,
  answers: Json,
) {
  return client
    .from("project_interviews")
    .update({ answers })
    .eq("id", interviewId)
    .eq("project_id", projectId)
    .eq("user_id", userId)
    .select(interviewColumns)
    .maybeSingle<ProjectInterview>()
}
