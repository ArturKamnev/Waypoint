import { SCENE_QUALITY_PROFILES, STATIC_SCENE_PROFILE } from "./scene-config"
import type { SceneQualityProfile } from "./scene-types"

interface NavigatorCapabilities extends Navigator {
  deviceMemory?: number
  connection?: { saveData?: boolean }
}

/** Selects a conservative quality tier from capabilities, never from user-agent strings. */
export class SceneQualityManager {
  static getProfile(): SceneQualityProfile {
    const capabilities = navigator as NavigatorCapabilities
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const isMobile = window.matchMedia("(max-width: 767px)").matches
    const saveData = capabilities.connection?.saveData === true
    const cores = capabilities.hardwareConcurrency ?? 4
    const memory = capabilities.deviceMemory ?? 4
    const dpr = window.devicePixelRatio || 1

    if (reducedMotion || saveData) {
      return STATIC_SCENE_PROFILE
    }

    if (isMobile || cores <= 2 || memory <= 2) {
      return { ...SCENE_QUALITY_PROFILES.low, dpr: 1 }
    }

    if (cores <= 4 || memory <= 4 || dpr > 2) {
      return SCENE_QUALITY_PROFILES.medium
    }

    return SCENE_QUALITY_PROFILES.high
  }
  static downgrade(profile: SceneQualityProfile, fps: number) {
    if (profile.level === "high" && fps < 48) return SCENE_QUALITY_PROFILES.medium
    if (profile.level === "medium" && fps < 34) return SCENE_QUALITY_PROFILES.low
    return null
  }
}
