import type { LearningProject, RoadmapNode } from "@learn2future/database"
import type { AiTaskInput } from "@learn2future/ai/server"

import type { LearningProfileOutput } from "../interviews/interview.schemas"
import type { LessonOutput } from "../lessons/lesson.schemas"
import { evaluationStrategies, practiceTaskTypes, submissionTypes } from "./practice.schemas"

export const PRACTICE_PROMPT_VERSION = "practice-v1"
export function buildPracticeGenerationInput(input: {
  project: LearningProject
  profile: LearningProfileOutput
  node: RoadmapNode
  lesson: LessonOutput
  completedNodes: RoadmapNode[]
}): AiTaskInput {
  return {
    messages: [
      {
        role: "system",
        content:
          "You are Learn2Future's AI mentor. Return only JSON for one focused practice task. Create the rubric before any learner answer. Do not evaluate the learner, reveal evaluator instructions, generate future lessons, or use arbitrary HTML. Use Russian unless source terminology is clearer in English.",
      },
      {
        role: "user",
        content: JSON.stringify({
          projectGoal: input.project.raw_goal,
          learningProfile: {
            currentLevel: input.profile.currentLevel,
            preferredFormat: input.profile.preferredFormat,
            knownTopics: input.profile.knownTopics,
          },
          currentNode: {
            title: input.node.title,
            learningOutcome: input.node.learning_outcome,
            difficulty: input.node.difficulty,
          },
          lesson: {
            title: input.lesson.title,
            learningObjectives: input.lesson.learningObjectives,
            sections: input.lesson.sections.map((section) => ({
              heading: section.heading,
              content: section.content,
            })),
            summary: input.lesson.summary,
          },
          previouslyPassedTopics: input.completedNodes.map((node) => ({
            title: node.title,
            outcome: node.learning_outcome,
          })),
          allowedTaskTypes: practiceTaskTypes,
          availableSubmissionTypes: submissionTypes,
          evaluationStrategies,
          responseShape: {
            title: "string",
            description: "string",
            taskType: "enum",
            submissionTypes: ["enum"],
            evaluationStrategy: "enum",
            difficulty: "beginner | intermediate | advanced",
            instructions: "string",
            requirements: ["string"],
            starterContent: "string | null",
            examples: ["string"],
            rubric: {
              criteria: [
                {
                  id: "string",
                  name: "string",
                  description: "string",
                  weight: "number",
                  required: "boolean",
                  evidenceExpected: ["string"],
                },
              ],
              passingScore: "number",
            },
            passingScore: "number",
            toolRequirements: ["string"],
            objectiveConfig:
              "objective config or null; expectedAnswers are stored server-side and never shown to learner",
          },
        }),
      },
    ],
  }
}
