import type { SceneQuality, SceneQualityProfile } from "./scene-types"

export const SCENE_QUALITY_PROFILES: Record<Exclude<SceneQuality, "static">, SceneQualityProfile> = {
  high: {
    level: "high",
    dpr: 1.5,
    antialias: true,
    targetFps: 60,
    starCount: 900,
    dustCount: 260,
    pulsarParticles: 12000,
    bloom: true,
  },
  medium: {
    level: "medium",
    dpr: 1.25,
    antialias: true,
    targetFps: 45,
    starCount: 580,
    dustCount: 130,
    pulsarParticles: 6000,
    bloom: true,
  },
  low: {
    level: "low",
    dpr: 1,
    antialias: false,
    targetFps: 30,
    starCount: 260,
    dustCount: 0,
    pulsarParticles: 2000,
    bloom: false,
  },
}

export const STATIC_SCENE_PROFILE: SceneQualityProfile = {
  level: "static",
  dpr: 1,
  antialias: false,
  targetFps: 0,
  starCount: 0,
  dustCount: 0,
  pulsarParticles: 0,
  bloom: false,
}
