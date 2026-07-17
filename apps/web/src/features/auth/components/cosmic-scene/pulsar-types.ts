import type * as THREE from "three"
import type { SceneQuality } from "./scene-types"

export interface PulsarQuality {
  level: Exclude<SceneQuality, "static">
  particleCount: number
  diskLayers: number
  bloomStrength: number
  grain: number
  showMagnetosphere: boolean
}

export interface PulsarUpdateContext {
  elapsed: number
  delta: number
  camera: THREE.Camera
}
