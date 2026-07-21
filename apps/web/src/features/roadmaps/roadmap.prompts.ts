import type { LearningProject, ProjectInterview } from "@learn2future/database"
import type { AiTaskInput } from "@learn2future/ai/server"

import type { LearningProfileOutput } from "../interviews/interview.schemas"
import { roadmapJsonSchema, type RoadmapGenerationOutput } from "./roadmap.schemas"

export const ROADMAP_PROMPT_VERSION = "roadmap-v3-compact-structured"
export const ROADMAP_SCHEMA_VERSION = "learning-roadmap-v3"

export function buildRoadmapGenerationInput(
  project: LearningProject,
  interview: ProjectInterview,
  profile: LearningProfileOutput,
): AiTaskInput {
  const messages: AiTaskInput["messages"] = [
    {
      role: "system",
      content:
        "You are Waypoint's personal learning mentor. Return only the requested JSON. Create exactly eight editable roadmap topics, not lessons or a complete course. Keep the roadmap title and description brief. Each node needs a short title, one concise description, and one measurable outcome; use short temporary IDs such as topic_1. Include only the required dependency edges needed for a sequential path. The final topic must be a practical capstone project. Do not generate UUIDs, database IDs, timestamps, statuses, metadata, explanations, or repeated text.",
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
  return {
    messages,
    structuredOutput: {
      name: "learning_roadmap",
      strict: true,
      schema: roadmapJsonSchema,
    },
    requireParameters: true,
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
          "Return only the requested JSON. Create an editable learning roadmap, not lessons: exactly eight concise, clear topics with one short description and measurable outcome each. End with practice or a capstone project. Required dependencies must not form cycles.",
      },
      input.messages[1]!,
    ],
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
          "Review the learning roadmap and return only the requested JSON in the provided shape. Do not add lessons or exercises. Check dependencies, available weekly time, title uniqueness, and cycles. Keep eight to twelve topics.",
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
