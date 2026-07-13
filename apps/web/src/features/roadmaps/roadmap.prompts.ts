import type { LearningProject, ProjectInterview } from "@learn2future/database"
import type { AiTaskInput } from "@learn2future/ai/server"

import type { LearningProfileOutput } from "../interviews/interview.schemas"
import type { RoadmapGenerationOutput } from "./roadmap.schemas"

export const ROADMAP_PROMPT_VERSION = "roadmap-v1"

export function buildRoadmapGenerationInput(
  project: LearningProject,
  interview: ProjectInterview,
  profile: LearningProfileOutput,
): AiTaskInput {
  return {
    messages: [
      {
        role: "system",
        content:
          "You are Learn2Future's AI mentor. Return only JSON. Create a concise editable learning roadmap, not lessons, exercises, or a course. Include 8-20 distinct topics, place missing prerequisites before dependent topics, and use directed dependencies from prerequisite to next topic. Required dependencies must be acyclic. Every node needs a concrete learning outcome and realistic time estimate. Use only node types foundation, theory, practice, project, checkpoint; edge types required, recommended; difficulties beginner, intermediate, advanced.",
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
