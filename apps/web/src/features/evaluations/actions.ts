"use server"

import { revalidatePath } from "next/cache"
import { finalizeAssessment, normalizeAssessment, shouldRunSecondary } from "./evaluation.service"
import { buildEvaluationInput, buildEvaluationRepairInput } from "./evaluation.prompts"
import { EVALUATION_PROMPT_VERSION } from "./evaluation.prompts"
import { evaluatorAssessmentSchema, objectiveEvaluationConfigSchema } from "./evaluation.schemas"
import { EvaluationToolRegistry, type EvaluationToolResult } from "./evaluation.tools"
import {
  applyEvaluationUnlockFromServer,
  claimSubmissionEvaluationFromServer,
  createEvaluationFromServer,
  createEvaluationRunFromServer,
  getAcceptedRoadmapForProject,
  getEvaluationForSubmission,
  getLatestLessonForNode,
  getLearningProject,
  getObjectiveEvaluationConfigFromServer,
  getPracticeTaskForUser,
  getRoadmapNode,
  markSubmissionEvaluationStateFromServer,
  practiceJson,
  type PracticeSubmission,
} from "@learn2future/database"
import { createSupabaseAiUsageStore } from "@learn2future/database/ai-usage"
import {
  createServerSupabaseClient,
  createServiceSupabaseClient,
} from "@learn2future/database/server"
import { executeConfiguredStructuredAiTask } from "@/features/ai/runtime-config"

import { learningProfileOutputSchema } from "../interviews/interview.schemas"
import { lessonOutputSchema } from "../lessons/lesson.schemas"
import { projectIdSchema } from "../projects/project.schema"
import { practiceNodeIdSchema, practiceTaskIdSchema } from "../practice/practice.schemas"
import { toPracticeTaskView } from "../practice/practice.types"

export type EvaluationActionResult = {
  status: "evaluated" | "evaluating" | "evaluation_failed" | "error"
  message: string
}

export async function evaluatePracticeSubmissionAction(
  projectId: string,
  nodeId: string,
  taskId: string,
  submissionId: string,
  userRequestedReview = false,
): Promise<EvaluationActionResult> {
  const context = await evaluationContext(projectId, nodeId, taskId, submissionId)
  if (!context) return { status: "error", message: "Проверка недоступна для этого ответа." }
  const { data: existing } = await getEvaluationForSubmission(
    context.trusted,
    context.submission.id,
  )
  if (existing) return { status: "evaluated", message: "Результат проверки уже готов." }
  const { data: claimed, error: claimError } = await claimSubmissionEvaluationFromServer(
    context.trusted,
    context.submission.id,
  )
  if (claimError) return { status: "error", message: "Не удалось начать проверку ответа." }
  if (!claimed) return { status: "evaluating", message: "Ответ уже проверяется или проверен." }
  try {
    const toolResults = await runTools(context)
    const objectiveRun = toolResults.find((result) => result.tool === "objective_answer")
    if (objectiveRun) await persistToolRun(context, objectiveRun)
    const primary = await runEvaluator(context, toolResults, false)
    const primaryRun = await persistEvaluatorRun(context, primary, "primary", toolResults)
    const needsSecondary = shouldRunSecondary({
      task: context.task,
      primary: primary.assessment,
      tools: toolResults,
      userRequested: userRequestedReview,
    })
    const secondary = needsSecondary
      ? await runEvaluator(context, toolResults, true, primary.assessment)
      : null
    const secondaryRun = secondary
      ? await persistEvaluatorRun(context, secondary, "secondary", toolResults)
      : null
    const final = finalizeAssessment(primary.assessment, secondary?.assessment ?? null)
    const { data: evaluation, error } = await createEvaluationFromServer(context.trusted, {
      submissionId: context.submission.id,
      primaryRunId: primaryRun.id,
      secondaryRunId: secondaryRun?.id ?? null,
      finalStatus: final.status,
      finalScore: final.score,
      finalFeedback: practiceJson(final.feedback),
      reviewReason: final.reviewReason,
    })
    if (error || !evaluation) throw new Error("Evaluation persistence failed")
    if (final.status === "passed") {
      const { error: unlockError } = await applyEvaluationUnlockFromServer(
        context.trusted,
        evaluation.id,
      )
      if (unlockError) throw unlockError
    }
    await markSubmissionEvaluationStateFromServer(context.trusted, context.submission.id, "evaluated")
    revalidate(projectId, nodeId)
    return {
      status: "evaluated",
      message: final.status === "passed" ? "Ответ принят, тема пройдена." : "Проверка готова.",
    }
  } catch {
    await markSubmissionEvaluationStateFromServer(
      context.trusted,
      context.submission.id,
      "evaluation_failed",
    )
    revalidate(projectId, nodeId)
    return {
      status: "evaluation_failed",
      message: "Проверка временно недоступна. Ответ сохранён — повторите позже.",
    }
  }
}

/** Reuses the saved answer after an infrastructure failure; it never creates another submission. */
export async function retryPracticeEvaluationAction(
  projectId: string,
  nodeId: string,
  taskId: string,
  submissionId: string,
): Promise<EvaluationActionResult> {
  return evaluatePracticeSubmissionAction(projectId, nodeId, taskId, submissionId)
}

async function evaluationContext(
  projectId: string,
  nodeId: string,
  taskId: string,
  submissionId: string,
) {
  if (
    !projectIdSchema.safeParse(projectId).success ||
    !practiceNodeIdSchema.safeParse(nodeId).success ||
    !practiceTaskIdSchema.safeParse(taskId).success
  )
    return null
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const { data: project } = await getLearningProject(supabase, user.id, projectId)
  if (!project) return null
  const { data: roadmap } = await getAcceptedRoadmapForProject(supabase, user.id, project.id)
  if (!roadmap) return null
  const { data: node } = await getRoadmapNode(supabase, roadmap.id, nodeId)
  if (!node) return null
  const { data: taskRow } = await getPracticeTaskForUser(supabase, {
    taskId,
    userId: user.id,
    projectId,
    roadmapId: roadmap.id,
    nodeId,
  })
  const task = taskRow ? toPracticeTaskView(taskRow) : null
  if (!task || !taskRow || !["ready", "fallback_ready"].includes(taskRow.status)) return null
  const { data: submission } = await supabase
    .from("practice_submissions")
    .select(
      "id, practice_task_id, project_id, node_id, user_id, attempt_number, submission_type, text_content, code_content, structured_answers, attachments, external_link, self_explanation, status, created_at, updated_at",
    )
    .eq("id", submissionId)
    .eq("practice_task_id", taskId)
    .eq("user_id", user.id)
    .maybeSingle<PracticeSubmission>()
  if (!submission) return null
  const { data: lesson } = await getLatestLessonForNode(
    supabase,
    user.id,
    projectId,
    roadmap.id,
    nodeId,
  )
  const lessonContent = lessonOutputSchema.safeParse(lesson?.content)
  if (!lessonContent.success) return null
  const { data: interview } = await (
    await import("@learn2future/database")
  ).getProjectInterview(supabase, user.id, projectId)
  const profile = learningProfileOutputSchema.safeParse(interview?.learning_profile)
  if (!profile.success) return null
  return {
    user,
    project,
    node,
    task,
    taskRow,
    submission,
    lesson: lessonContent.data,
    profile: profile.data,
    trusted: createServiceSupabaseClient(),
  }
}

async function runTools(context: NonNullable<Awaited<ReturnType<typeof evaluationContext>>>) {
  const toolName =
    context.task.evaluationStrategy === "ai_with_code_execution"
      ? "code"
      : context.task.evaluationStrategy === "ai_with_file_analysis"
        ? "file"
        : context.task.evaluationStrategy === "objective_check" ||
            context.task.evaluationStrategy === "ai_with_objective_check"
          ? "objective"
          : null
  if (!toolName) return [] as EvaluationToolResult[]
  const registry = new EvaluationToolRegistry()
  if (toolName !== "objective") {
    const tool = registry.get(toolName)
    if (!tool) throw new Error("Evaluation tool registry is unavailable")
    return [
      await tool.evaluate({
        submission: { structuredAnswers: null, textContent: null },
        config: null,
      }),
    ]
  }
  const { data } = await getObjectiveEvaluationConfigFromServer(context.trusted, context.task.id)
  const config = objectiveEvaluationConfigSchema.safeParse(data?.objective_config)
  const tool = registry.get("objective")
  if (!tool) throw new Error("Objective tool registry is unavailable")
  return [
    await tool.evaluate({
      submission: {
        structuredAnswers: toAnswers(context.submission.structured_answers),
        textContent: context.submission.text_content,
      },
      config: config.success ? config.data : null,
    }),
  ]
}

async function runEvaluator(
  context: NonNullable<Awaited<ReturnType<typeof evaluationContext>>>,
  tools: EvaluationToolResult[],
  secondary: boolean,
  primary?: ReturnType<typeof normalizeAssessment>,
) {
  const requestId = crypto.randomUUID()
  const result = await executeConfiguredStructuredAiTask(createSupabaseAiUsageStore(context.trusted), {
    userId: context.user.id,
    projectId: context.project.id,
    taskType: secondary ? "evaluation_review" : "answer_evaluation",
    requestId,
    outputSchema: evaluatorAssessmentSchema,
    promptVersion: EVALUATION_PROMPT_VERSION,
    schemaVersion: "evaluation-v1",
    repair: { buildInput: buildEvaluationRepairInput },
    input: buildEvaluationInput(
      {
        projectGoal: context.project.raw_goal,
        topic: context.node.title,
        learningOutcome: context.node.learning_outcome,
        lessonContext: context.lesson.summary,
        task: {
          title: context.task.title,
          instructions: context.task.instructions,
          rubric: context.task.rubric,
          passingScore: context.task.passingScore,
        },
        submission: submissionForPrompt(context.submission),
        priorAttempts: context.submission.attempt_number,
        toolResults: tools,
        primary,
      },
      secondary,
    ),
  })
  const normalized = normalizeAssessment(context.task, result.data)
  const assessment = tools.some((tool) => tool.status === "tool_unavailable")
    ? { ...normalized, confidence: Math.min(normalized.confidence, 0.6) }
    : normalized
  return { assessment, provider: result.provider, model: result.model, requestId: result.requestId }
}

async function persistToolRun(
  context: NonNullable<Awaited<ReturnType<typeof evaluationContext>>>,
  result: EvaluationToolResult,
) {
  return createEvaluationRunFromServer(context.trusted, {
    submissionId: context.submission.id,
    userId: context.user.id,
    evaluatorType: "objective_tool",
    provider: "system",
    model: result.tool,
    status: result.status === "completed" ? "retry" : "evaluation_failed",
    criteriaResults: practiceJson([]),
    toolResults: practiceJson(result),
    score: typeof result.evidence.score === "number" ? result.evidence.score : 0,
    confidence: result.confidence,
    feedback: practiceJson({}),
    requiresSecondaryReview: result.status === "tool_unavailable",
    aiRequestId: null,
  })
}
async function persistEvaluatorRun(
  context: NonNullable<Awaited<ReturnType<typeof evaluationContext>>>,
  result: Awaited<ReturnType<typeof runEvaluator>>,
  evaluatorType: "primary" | "secondary",
  tools: EvaluationToolResult[],
) {
  const { data, error } = await createEvaluationRunFromServer(context.trusted, {
    submissionId: context.submission.id,
    userId: context.user.id,
    evaluatorType,
    provider: result.provider,
    model: result.model,
    status: result.assessment.status,
    criteriaResults: practiceJson(result.assessment.criteriaResults),
    toolResults: tools.length ? practiceJson(tools) : null,
    score: result.assessment.score,
    confidence: result.assessment.confidence,
    feedback: practiceJson(result.assessment),
    requiresSecondaryReview: result.assessment.requiresSecondaryReview,
    aiRequestId: result.requestId,
  })
  if (error || !data) throw new Error("Evaluation run persistence failed")
  return data
}
function toAnswers(value: unknown) {
  return value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.values(value).every((entry) => typeof entry === "string")
    ? (value as Record<string, string>)
    : null
}
function submissionForPrompt(submission: PracticeSubmission) {
  return {
    submissionType: submission.submission_type,
    text: submission.text_content,
    code: submission.code_content,
    structuredAnswers: submission.structured_answers,
    link: submission.external_link,
    selfExplanation: submission.self_explanation,
  }
}
function revalidate(projectId: string, nodeId: string) {
  revalidatePath(`/projects/${projectId}/learn/${nodeId}`)
  revalidatePath(`/projects/${projectId}/roadmap`)
}
