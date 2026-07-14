import type { SupabaseClient } from "@supabase/supabase-js"

import type { Database, Json, PracticeSubmission, PracticeTask } from "../types"

const taskColumns =
  "id, project_id, roadmap_id, node_id, lesson_id, user_id, status, task_type, submission_types, evaluation_strategy, title, instructions, content, rubric, tool_requirements, passing_score, prompt_version, ai_request_id, generation_version, generation_started_at, generation_completed_at, failure_code, attempt_count, generation_metadata, created_at, updated_at, archived_at" as const
const submissionColumns =
  "id, practice_task_id, project_id, node_id, user_id, attempt_number, idempotency_key, submission_type, text_content, code_content, structured_answers, attachments, external_link, self_explanation, status, created_at, updated_at" as const

export async function getLatestPracticeTaskForLesson(
  client: SupabaseClient<Database>,
  input: { userId: string; projectId: string; roadmapId: string; nodeId: string; lessonId: string },
) {
  return client
    .from("practice_tasks")
    .select(taskColumns)
    .eq("user_id", input.userId)
    .eq("project_id", input.projectId)
    .eq("roadmap_id", input.roadmapId)
    .eq("node_id", input.nodeId)
    .eq("lesson_id", input.lessonId)
    .order("generation_version", { ascending: false })
    .limit(1)
    .maybeSingle<PracticeTask>()
}

export async function getPracticeTaskForUser(
  client: SupabaseClient<Database>,
  input: { taskId: string; userId: string; projectId: string; roadmapId: string; nodeId: string },
) {
  return client
    .from("practice_tasks")
    .select(taskColumns)
    .eq("id", input.taskId)
    .eq("user_id", input.userId)
    .eq("project_id", input.projectId)
    .eq("roadmap_id", input.roadmapId)
    .eq("node_id", input.nodeId)
    .maybeSingle<PracticeTask>()
}

export async function createPracticeTaskReservation(
  client: SupabaseClient<Database>,
  input: {
    projectId: string
    roadmapId: string
    nodeId: string
    lessonId: string
    userId: string
    title: string
    promptVersion: string
    requestId: string
    generationVersion: number
  },
) {
  return client
    .from("practice_tasks")
    .insert({
      project_id: input.projectId,
      roadmap_id: input.roadmapId,
      node_id: input.nodeId,
      lesson_id: input.lessonId,
      user_id: input.userId,
      title: input.title,
      prompt_version: input.promptVersion,
      ai_request_id: input.requestId,
      generation_version: input.generationVersion,
      status: "generating",
      generation_started_at: new Date().toISOString(),
      attempt_count: 1,
    })
    .select(taskColumns)
    .single<PracticeTask>()
}

export async function updatePracticeTaskFromServer(
  client: SupabaseClient<Database>,
  taskId: string,
  values: Partial<
    Pick<
      Database["public"]["Tables"]["practice_tasks"]["Update"],
      | "status"
      | "task_type"
      | "submission_types"
      | "evaluation_strategy"
      | "title"
      | "instructions"
      | "content"
      | "rubric"
      | "tool_requirements"
      | "passing_score"
      | "ai_request_id"
      | "archived_at"
      | "generation_started_at"
      | "generation_completed_at"
      | "failure_code"
      | "attempt_count"
      | "generation_metadata"
    >
  >,
) {
  return client
    .from("practice_tasks")
    .update(values)
    .eq("id", taskId)
    .select(taskColumns)
    .single<PracticeTask>()
}

export async function archivePracticeTaskFromServer(
  client: SupabaseClient<Database>,
  taskId: string,
) {
  return updatePracticeTaskFromServer(client, taskId, {
    status: "archived",
    archived_at: new Date().toISOString(),
  })
}

export async function getLatestPracticeSubmission(
  client: SupabaseClient<Database>,
  input: { practiceTaskId: string; userId: string },
) {
  return client
    .from("practice_submissions")
    .select(submissionColumns)
    .eq("practice_task_id", input.practiceTaskId)
    .eq("user_id", input.userId)
    .order("attempt_number", { ascending: false })
    .limit(1)
    .maybeSingle<PracticeSubmission>()
}

export async function savePracticeSubmissionFromServer(
  client: SupabaseClient<Database>,
  input: {
    submissionId?: string
    task: PracticeTask
    attemptNumber: number
    idempotencyKey: string
    status: "draft" | "submitted"
    submissionType: string
    textContent: string | null
    codeContent: string | null
    structuredAnswers: Json | null
    attachments: Json | null
    externalLink: string | null
    selfExplanation: string | null
  },
) {
  const values = {
    submission_type: input.submissionType,
    text_content: input.textContent,
    code_content: input.codeContent,
    structured_answers: input.structuredAnswers,
    attachments: input.attachments,
    external_link: input.externalLink,
    self_explanation: input.selfExplanation,
    status: input.status,
  }
  if (input.submissionId)
    return client
      .from("practice_submissions")
      .update(values)
      .eq("id", input.submissionId)
      .select(submissionColumns)
      .single<PracticeSubmission>()
  return client
    .from("practice_submissions")
    .insert({
      practice_task_id: input.task.id,
      project_id: input.task.project_id,
      node_id: input.task.node_id,
      user_id: input.task.user_id,
      attempt_number: input.attemptNumber,
      idempotency_key: input.idempotencyKey,
      ...values,
    })
    .select(submissionColumns)
    .single<PracticeSubmission>()
}

export function practiceJson(value: unknown): Json {
  return value as Json
}
