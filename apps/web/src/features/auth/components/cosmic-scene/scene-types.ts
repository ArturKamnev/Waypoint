export type SceneQuality = "high" | "medium" | "low" | "static"

export type RendererKind = "webgl" | "webgpu"

export interface SceneQualityProfile {
  level: SceneQuality
  dpr: number
  antialias: boolean
  targetFps: number
  starCount: number
  dustCount: number
  pulsarParticles: number
  bloom: boolean
}

export interface CosmicSceneEngineOptions {
  quality: SceneQualityProfile
  onReady?: () => void
  onStaticFallback?: () => void
}

declare global {
  interface Window {
    /** Development and browser-test escape hatch; never enabled by product UI. */
    __WAYPOINT_AUTH_SCENE_FORCE_ERROR__?: boolean
  }
}
