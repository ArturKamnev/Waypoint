import { describe, expect, it } from "vitest"

import type { Lesson, PracticeTask, ProjectInterview } from "@learn2future/database"
import { validateRoadmapGraph } from "@learn2future/core"

import { LearningProfileFallbackFactory } from "../../apps/web/src/features/interviews/learning-profile-fallback.factory"
import { GoalValidationFallbackFactory } from "../../apps/web/src/features/interviews/goal-validation-fallback.factory"
import { toInterviewView } from "../../apps/web/src/features/interviews/interview.view"
import { LessonFallbackFactory } from "../../apps/web/src/features/lessons/lesson-fallback.factory"
import { toLessonView } from "../../apps/web/src/features/lessons/lesson.types"
import { PracticeFallbackFactory } from "../../apps/web/src/features/practice/practice-fallback.factory"
import { toPracticeTaskView } from "../../apps/web/src/features/practice/practice.types"
import { RoadmapFallbackFactory } from "../../apps/web/src/features/roadmaps/roadmap-fallback.factory"
import { validateGeneratedRoadmap } from "../../apps/web/src/features/roadmaps/roadmap.schemas"

const profile = LearningProfileFallbackFactory.create({
  project: { raw_goal: "Освоить Python для автоматизации", current_level: null, weekly_hours: null },
  validation: {
    isValid: true,
    normalizedGoal: "Освоить Python для автоматизации",
    detectedDirection: "python",
    clarification: null,
    warnings: [],
    questions: [],
  },
  answers: { known_topics: ["Базовые вычисления"], constraints: "Заниматься вечером" },
})

const node = {
  title: "Переменные и типы данных",
  description: "Базовая тема о хранении и преобразовании данных в программе.",
  learning_outcome: "Объяснять назначение переменных и выбирать подходящий тип данных.",
}

describe("Deterministic fallback factories", () => {
  it("unit: creates valid interview questions when goal validation has no model fallback", () => {
    const fallback = GoalValidationFallbackFactory.create({
      raw_goal: "Освоить Python для автоматизации повторяющихся задач",
      direction: "python",
    })

    expect(fallback.isValid).toBe(true)
    expect(fallback.questions).toHaveLength(4)
    expect(fallback.questions.every((question) => question.text.length >= 10)).toBe(true)
  })

  it("unit: creates a Russian learning profile without an AI call", () => {
    expect(profile.goal).toContain("Python")
    expect(profile.currentLevel).toBe("beginner")
    expect(profile.summary).toContain("базовый")
  })

  it("unit: creates valid editable plans for every supported track", () => {
    for (const direction of ["python", "python_backend", "web_development", "undecided"] as const) {
      const roadmap = RoadmapFallbackFactory.create({
        project: { direction, weekly_hours: 5 },
        profile: { ...profile, direction },
      })
      expect(roadmap.nodes).toHaveLength(8)
      expect(validateGeneratedRoadmap(roadmap)).toEqual([])
      expect(roadmap.title).toContain("Базовый")
    }
  })

  it("unit: creates a compact lesson with every required teaching block", () => {
    const lesson = LessonFallbackFactory.create(node)
    expect(lesson.sections.map((section) => section.heading)).toEqual([
      "Цель темы",
      "Основные понятия",
    ])
    expect(lesson.examples).toHaveLength(1)
    expect(lesson.commonMistakes.length).toBeGreaterThan(0)
    expect(lesson.summary).toContain("Переменные")
  })

  it("unit: creates the universal practice rubric with the required 40/30/20/10 weights", () => {
    const task = PracticeFallbackFactory.create(node)
    expect(task.rubric.criteria.reduce((total, criterion) => total + criterion.weight, 0)).toBe(100)
    expect(task.rubric.criteria.map(({ id, weight }) => ({ id, weight }))).toEqual([
      { id: "understanding", weight: 40 },
      { id: "accuracy", weight: 30 },
      { id: "example", weight: 20 },
      { id: "clarity", weight: 10 },
    ])
    expect(task.rubric.passingScore).toBe(60)
  })

  it("integration: persisted fallback profile is read as an existing completed interview", () => {
    const stored = {
      id: "interview-1",
      status: "completed",
      validator_result: {
        isValid: true,
        normalizedGoal: profile.goal,
        detectedDirection: profile.direction,
        clarification: null,
        warnings: [],
        questions: [],
      },
      questions: [],
      answers: {},
      learning_profile: profile,
      actual_model: "deterministic_fallback",
    } as unknown as ProjectInterview
    expect(toInterviewView(stored)).toMatchObject({ learningProfile: profile, usedFallback: true })
  })

  it("integration: roadmap fallback graph remains valid for transactional graph persistence", () => {
    const roadmap = RoadmapFallbackFactory.create({
      project: { direction: "python_backend", weekly_hours: 5 },
      profile: { ...profile, direction: "python_backend" },
    })
    const graph = validateRoadmapGraph({
      nodes: roadmap.nodes.map((item) => ({
        id: item.temporaryId,
        title: item.title,
        type: item.type,
        orderIndex: item.orderIndex,
      })),
      edges: roadmap.edges.map((item) => ({
        sourceId: item.sourceTemporaryId,
        targetId: item.targetTemporaryId,
        type: item.type,
      })),
    })
    expect(graph.valid).toBe(true)
  })

  it("integration: a saved fallback lesson is loaded without regeneration", () => {
    const fallback = LessonFallbackFactory.create(node)
    const stored = {
      id: "lesson-1",
      status: "fallback_ready",
      content: fallback,
      generation_version: 1,
    } as unknown as Lesson
    expect(toLessonView(stored)).toMatchObject({ id: "lesson-1", status: "fallback_ready", title: fallback.title })
  })

  it("integration: a saved fallback practice task is loaded without regeneration", () => {
    const fallback = PracticeFallbackFactory.create(node)
    const stored = {
      id: "practice-1",
      status: "fallback_ready",
      task_type: fallback.taskType,
      submission_types: fallback.submissionTypes,
      evaluation_strategy: fallback.evaluationStrategy,
      title: fallback.title,
      instructions: fallback.instructions,
      content: {
        description: fallback.description,
        difficulty: fallback.difficulty,
        requirements: fallback.requirements,
        starterContent: fallback.starterContent,
        examples: fallback.examples,
      },
      rubric: fallback.rubric,
      tool_requirements: fallback.toolRequirements,
      passing_score: fallback.rubric.passingScore,
      generation_version: 1,
    } as unknown as PracticeTask
    expect(toPracticeTaskView(stored)).toMatchObject({
      id: "practice-1",
      status: "fallback_ready",
      passingScore: 60,
    })
  })
})
