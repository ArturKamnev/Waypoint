"use server"

import { revalidatePath } from "next/cache"
import {
  evaluationFallbackText,
  finalizeAssessment,
  normalizeAssessment,
} from "./evaluation.service"
import { buildEvaluationInput } from "./evaluation.prompts"
import { EVALUATION_PROMPT_VERSION } from "./evaluation.prompts"
import {
  evaluatorAiResponseSchema,
  objectiveEvaluationConfigSchema,
  type EvaluatorAiResponse,
} from "./evaluation.schemas"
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
import { getCurrentAiLocale } from "@/features/ai/locale"
import type { Locale } from "@/i18n"

import { learningProfileOutputSchema } from "../interviews/interview.schemas"
import { lessonOutputSchema } from "../lessons/lesson.schemas"
import { projectIdSchema } from "../projects/project.schema"
import { practiceNodeIdSchema, practiceTaskIdSchema } from "../practice/practice.schemas"
import { toPracticeTaskView } from "../practice/practice.types"

export type EvaluationActionResult = {
  status: "evaluated" | "evaluating" | "evaluation_failed" | "error"
  code: EvaluationActionCode
}

export const EVALUATION_ACTION_CODES = [
  "EVALUATION_UNAVAILABLE",
  "EVALUATION_ALREADY_READY",
  "EVALUATION_START_FAILED",
  "EVALUATION_IN_PROGRESS",
  "EVALUATION_PASSED",
  "EVALUATION_COMPLETED",
  "EVALUATION_FAILED",
] as const

export type EvaluationActionCode = (typeof EVALUATION_ACTION_CODES)[number]

export async function evaluatePracticeSubmissionAction(
  projectId: string,
  nodeId: string,
  taskId: string,
  submissionId: string,
): Promise<EvaluationActionResult> {
  const context = await evaluationContext(projectId, nodeId, taskId, submissionId)
  if (!context) return { status: "error", code: "EVALUATION_UNAVAILABLE" }
  const { data: existing } = await getEvaluationForSubmission(
    context.trusted,
    context.submission.id,
  )
  if (existing) return { status: "evaluated", code: "EVALUATION_ALREADY_READY" }
  const { data: claimed, error: claimError } = await claimSubmissionEvaluationFromServer(
    context.trusted,
    context.submission.id,
  )
  if (claimError) return { status: "error", code: "EVALUATION_START_FAILED" }
  if (!claimed) return { status: "evaluating", code: "EVALUATION_IN_PROGRESS" }
  try {
    const toolResults = await runTools(context)
    const objectiveRun = toolResults.find((result) => result.tool === "objective_answer")
    if (objectiveRun) await persistToolRun(context, objectiveRun)
    const primary =
      objectiveRun?.status === "completed"
        ? objectiveAssessment(context, objectiveRun)
        : await runEvaluator(context, toolResults)
    const primaryRun = await persistEvaluatorRun(context, primary, "primary", toolResults)
    // Low confidence is retained for review, but never triggers a second AI call.
    const final = finalizeAssessment(primary.assessment, null)
    const { data: evaluation, error } = await createEvaluationFromServer(context.trusted, {
      submissionId: context.submission.id,
      primaryRunId: primaryRun.id,
      secondaryRunId: null,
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
    await markSubmissionEvaluationStateFromServer(
      context.trusted,
      context.submission.id,
      "evaluated",
    )
    revalidate(projectId, nodeId)
    return {
      status: "evaluated",
      code: final.status === "passed" ? "EVALUATION_PASSED" : "EVALUATION_COMPLETED",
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
      code: "EVALUATION_FAILED",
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
    locale: await getCurrentAiLocale(user.id),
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
) {
  const requestId = crypto.randomUUID()
  const result = await executeConfiguredStructuredAiTask(
    createSupabaseAiUsageStore(context.trusted),
    {
      userId: context.user.id,
      projectId: context.project.id,
      taskType: "answer_evaluation",
      requestId,
      outputSchema: evaluatorAiResponseSchema,
      promptVersion: EVALUATION_PROMPT_VERSION,
      schemaVersion: "evaluation-v1",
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
        },
        false,
      ),
    },
    context.locale,
  )
  const normalized = assessmentFromAiResponse(context.task, result.data, context.locale)
  const assessment = tools.some((tool) => tool.status === "tool_unavailable")
    ? { ...normalized, confidence: Math.min(normalized.confidence, 0.6) }
    : normalized
  return { assessment, provider: result.provider, model: result.model, requestId: result.requestId }
}

function objectiveAssessment(
  context: NonNullable<Awaited<ReturnType<typeof evaluationContext>>>,
  result: EvaluationToolResult,
) {
  const copy = evaluationFallbackText(context.locale)
  const score = typeof result.evidence.score === "number" ? result.evidence.score : 0
  const passed = result.evidence.passed === true
  const criteriaResults = context.task.rubric.criteria.map((criterion) => ({
    criterionId: criterion.id,
    score: Math.round((criterion.weight * score) / 100),
    maxScore: criterion.weight,
    passed,
    evidence: passed
      ? copy.matchesExpected
      : copy.doesNotMatchExpected,
    feedback: passed ? copy.criterionMet : copy.checkAndRetry,
  }))
  const assessment = normalizeAssessment(context.task, {
    status: passed ? "passed" : "needs_revision",
    score,
    confidence: result.confidence,
    criteriaResults,
    strengths: passed ? [copy.automatedCheckPassed] : [],
    mistakes: passed ? [] : [copy.automatedCheckFailed],
    missingConcepts: [],
    feedback: passed
      ? copy.answerChecked
      : copy.reviseAndResubmit,
    nextAction: passed ? copy.nextStep : copy.reviseAnswer,
    requiresSecondaryReview: false,
  }, context.locale)
  return { assessment, provider: "system", model: result.tool, requestId: null }
}

function assessmentFromAiResponse(
  task: NonNullable<Awaited<ReturnType<typeof evaluationContext>>>["task"],
  response: EvaluatorAiResponse,
  locale: Locale,
) {
  const byId = new Map(response.criterionResults.map((result) => [result.criterionId, result]))
  const criteriaResults = task.rubric.criteria.map((criterion) => {
    const result = byId.get(criterion.id)
    const score = Math.round(
      (criterion.weight * Math.max(0, Math.min(100, result?.score ?? 0))) / 100,
    )
    return {
      criterionId: criterion.id,
      score,
      maxScore: criterion.weight,
      passed: score >= Math.ceil(criterion.weight * 0.7),
      evidence: result?.evidence ?? evaluationFallbackText(locale).missingEvidence,
      feedback: result?.feedback ?? evaluationFallbackText(locale).reviseCriterion,
    }
  })
  const score = criteriaResults.reduce((total, criterion) => total + criterion.score, 0)
  const requiredPassed = task.rubric.criteria
    .filter((criterion) => criterion.required)
    .every(
      (criterion) => criteriaResults.find((result) => result.criterionId === criterion.id)?.passed,
    )
  return {
    status:
      score >= task.passingScore && requiredPassed
        ? ("passed" as const)
        : ("needs_revision" as const),
    score,
    confidence: response.confidence,
    criteriaResults,
    strengths: [],
    mistakes: [],
    missingConcepts: [],
    feedback: response.summary,
    nextAction:
      score >= task.passingScore && requiredPassed
        ? evaluationFallbackText(locale).nextStep
        : evaluationFallbackText(locale).reviseAnswer,
    requiresSecondaryReview: false,
  }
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
    contentLocale: context.locale,
  })
}
async function persistEvaluatorRun(
  context: NonNullable<Awaited<ReturnType<typeof evaluationContext>>>,
  result: Awaited<ReturnType<typeof runEvaluator>> | ReturnType<typeof objectiveAssessment>,
  evaluatorType: "primary",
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
    contentLocale: context.locale,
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
