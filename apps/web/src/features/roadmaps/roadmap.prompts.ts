import type { LearningProject, ProjectInterview } from "@learn2future/database"
import type { AiTaskInput } from "@learn2future/ai/server"

import type { LearningProfileOutput } from "../interviews/interview.schemas"
import { roadmapJsonSchema, type RoadmapGenerationOutput } from "./roadmap.schemas"

export const ROADMAP_PROMPT_VERSION = "roadmap-v2-structured"
export const ROADMAP_SCHEMA_VERSION = "learning-roadmap-v2"

export function buildRoadmapGenerationInput(
  project: LearningProject,
  interview: ProjectInterview,
  profile: LearningProfileOutput,
): AiTaskInput {
  const messages: AiTaskInput["messages"] = [
      {
        role: "system",
        content:
          "Create a concise editable learning roadmap, not lessons or a course. Create 8-15 topics. Each description is 1-3 sentences, each learning outcome is one measurable action, and the final node is practical or project work. Required dependencies are acyclic.",
      },
      {
        role: "user",
        content: JSON.stringify({
          project: {
            title: project.title,
            goal: project.raw_goal,
            direction: project.direction,
            currentLevel: project.current_level,
            weeklyHours: project.weekly_hours,
          },
          learningProfile: profile,
          interviewAnswers: interview.answers,
          responseShape: {
            title: "string",
            description: "string",
            estimatedWeeks: "integer",
            nodes: [
              {
                temporaryId: "unique string",
                title: "string",
                description: "string",
                learningOutcome: "string",
                difficulty: "beginner | intermediate | advanced",
                estimatedMinutes: "integer",
                type: "foundation | theory | practice | project | checkpoint",
                orderIndex: "integer",
              },
            ],
            edges: [
              {
                sourceTemporaryId: "node temporaryId",
                targetTemporaryId: "node temporaryId",
                type: "required | recommended",
              },
            ],
          },
        }),
      },
    ]
  const structuredOutput = { name: "learning_roadmap", strict: true as const, schema: roadmapJsonSchema }
  return {
    messages,
    structuredOutput,
    requireParameters: true,
    responseHealing: true,
    maxOutputTokens: 2200,
  }
}

export function buildCompactRoadmapGenerationInput(
  project: LearningProject,
  interview: ProjectInterview,
  profile: LearningProfileOutput,
): AiTaskInput {
  const input = buildRoadmapGenerationInput(project, interview, profile)
  return {
    ...input,
    messages: [
      {
        role: "system",
        content:
          "Create a compact editable learning roadmap, never lessons. Use exactly 8 topics, very short titles, one short sentence per description, one measurable outcome, and finish with practical or project work. Required dependencies are acyclic.",
      },
      input.messages[1]!,
    ],
    maxOutputTokens: 1400,
  }
}

export function buildRoadmapRepairInput(
  invalidOutput: unknown,
  issuePaths: readonly string[],
): AiTaskInput {
  return {
    messages: [
      {
        role: "system",
        content:
          "Repair only the JSON structure to satisfy the supplied JSON Schema. Preserve the roadmap meaning. Return the corrected object only; do not add commentary.",
      },
      {
        role: "user",
        content: JSON.stringify({ invalidOutput, issuePaths, schema: roadmapJsonSchema }),
      },
    ],
    structuredOutput: { name: "learning_roadmap_repair", strict: true, schema: roadmapJsonSchema },
    requireParameters: true,
    responseHealing: true,
    maxOutputTokens: 1800,
  }
}

export function buildRoadmapReviewInput(
  project: LearningProject,
  profile: LearningProfileOutput,
  roadmap: RoadmapGenerationOutput,
): AiTaskInput {
  return {
    messages: [
      {
        role: "system",
        content:
          "You are a senior learning-plan reviewer. Return only corrected JSON in the supplied shape. Keep this a roadmap only: no lessons or exercises. Check that prerequisites are present, estimates fit available weekly time, node titles are distinct, and required dependencies are acyclic. Preserve 8-20 nodes.",
      },
      {
        role: "user",
        content: JSON.stringify({
          project: { goal: project.raw_goal, weeklyHours: project.weekly_hours },
          learningProfile: profile,
          candidateRoadmap: roadmap,
        }),
      },
    ],
  }
}
