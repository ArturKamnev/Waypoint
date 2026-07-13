export const PRODUCT_NAME = "Learn2Future" as const

export const PRODUCT_STAGE = "mvp-development" as const

export const SUPPORTED_LEARNING_TRACKS = ["python", "python-backend"] as const

export type SupportedLearningTrack = (typeof SUPPORTED_LEARNING_TRACKS)[number]
