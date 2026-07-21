export const PROJECT_STATUSES = [
  "draft",
  "interview",
  "roadmap_review",
  "active",
  "paused",
  "completed",
  "archived",
] as const

export type ProjectStatus = (typeof PROJECT_STATUSES)[number]

export const PROJECT_DIRECTIONS = [
  "undecided",
  "python",
  "python_backend",
  "web_development",
] as const
export type ProjectDirection = (typeof PROJECT_DIRECTIONS)[number]

export const PROJECT_LEVELS = ["beginner", "foundations", "small_projects"] as const
export type ProjectLevel = (typeof PROJECT_LEVELS)[number]

export interface LearningProjectInput {
  title: string
  rawGoal: string
  direction: ProjectDirection | null
  currentLevel: ProjectLevel | null
  weeklyHours: number | null
}
