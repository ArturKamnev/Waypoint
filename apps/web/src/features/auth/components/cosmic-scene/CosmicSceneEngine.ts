import * as THREE from "three"
import { CosmicDust } from "./CosmicDust"
import { Pulsar } from "./Pulsar"
import { PulsarPostProcessing } from "./PulsarPostProcessing"
import { PULSAR_QUALITY } from "./pulsar-config"
import { SceneQualityManager } from "./SceneQualityManager"
import { StarField } from "./StarField"
import { disposeObject } from "./scene-utils"
import type { CosmicSceneEngineOptions, RendererKind } from "./scene-types"
import type { AuthVisualState } from "./auth-visual-state"

function pulsarQuality(level: CosmicSceneEngineOptions["quality"]["level"]) {
  return PULSAR_QUALITY[level === "static" ? "low" : level]
}

/**
 * WebGL implementation for stage one. The public renderer-kind seam leaves room
 * for a WebGPURenderer + TSL implementation without changing the React boundary.
 */
export class CosmicSceneEngine {
  readonly rendererKind: RendererKind = "webgl"
  private readonly canvas: HTMLCanvasElement
  private readonly options: CosmicSceneEngineOptions
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(44, 1, 0.1, 100)
  private readonly timer = new THREE.Timer()
  private renderer: THREE.WebGLRenderer | null = null
  private pulsar: Pulsar | null = null
  private postProcessing: PulsarPostProcessing | null = null
  private quality: CosmicSceneEngineOptions["quality"]
  private animationFrame: number | null = null
  private lastFrameAt = 0
  private running = false
  private performanceStartedAt = 0
  private measuredFrames = 0
  private qualityMeasured = false
  private authState: AuthVisualState = "idle"
  private readonly cursorTarget = new THREE.Vector2()
  private readonly cursorCurrent = new THREE.Vector2()

  constructor(canvas: HTMLCanvasElement, options: CosmicSceneEngineOptions) {
    this.canvas = canvas
    this.options = options
    this.quality = options.quality
  }

  start() {
    if (window.__WAYPOINT_AUTH_SCENE_FORCE_ERROR__) {
      throw new Error("Forced auth scene failure")
    }

    const { quality } = this
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: quality.antialias,
      alpha: true,
      powerPreference: "high-performance",
    })
    this.renderer.setPixelRatio(quality.dpr)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.82
    this.scene.background = new THREE.Color("#050812")
    this.camera.position.set(0, 0, 8.5)
    this.scene.add(new StarField(quality.starCount, 42, 0.026).points)
    this.scene.add(new StarField(Math.round(quality.starCount * 0.42), 744, 0.045).points)
    if (quality.dustCount > 0) {
      this.scene.add(new CosmicDust(quality.dustCount).points)
    }
    this.createPulsar()
    if (quality.bloom) this.postProcessing = new PulsarPostProcessing(this.renderer, this.scene, this.camera, pulsarQuality(quality.level).bloomStrength, pulsarQuality(quality.level).grain)

    this.resize()
    document.addEventListener("visibilitychange", this.handleVisibilityChange)
    this.running = true
    this.performanceStartedAt = performance.now()
    this.options.onReady?.()
    this.animate(0)
  }

  resize = () => {
    if (!this.renderer) return
    const width = this.canvas.clientWidth
    const height = this.canvas.clientHeight
    if (width === 0 || height === 0) return
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
    this.pulsar?.resize(width)
    this.postProcessing?.setSize(width, height)
  }

  destroy() {
    this.running = false
    if (this.animationFrame !== null) cancelAnimationFrame(this.animationFrame)
    this.animationFrame = null
    document.removeEventListener("visibilitychange", this.handleVisibilityChange)
    disposeObject(this.scene)
    this.scene.clear()
    this.postProcessing?.dispose()
    this.postProcessing = null
    if (this.renderer) {
      this.renderer.dispose()
      this.renderer.forceContextLoss()
      this.renderer = null
    }
  }

  setAuthVisualState(state: AuthVisualState) { this.authState = state }
  setCursor(x: number, y: number) { this.cursorTarget.set(THREE.MathUtils.clamp(x, -1, 1), THREE.MathUtils.clamp(y, -1, 1)) }

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.stopLoop()
    } else if (this.running) {
      this.animate(0)
    }
  }

  private stopLoop() {
    if (this.animationFrame !== null) cancelAnimationFrame(this.animationFrame)
    this.animationFrame = null
  }

  private animate = (now: number) => {
    if (!this.running || document.hidden || !this.renderer) return
    const minFrameDuration = 1000 / this.quality.targetFps
    if (now - this.lastFrameAt >= minFrameDuration) {
      this.lastFrameAt = now
      this.timer.update(now)
      const elapsed = this.timer.getElapsed()
      const delta = Math.min(this.timer.getDelta(), 0.05)
      const motion = this.authState === "formFocused" || this.authState === "submitting" ? 0.25 : 1
      this.cursorCurrent.lerp(this.cursorTarget, 0.045 * motion)
      this.camera.position.x = this.cursorCurrent.x * 0.11 * motion
      this.camera.position.y = this.cursorCurrent.y * 0.07 * motion
      this.camera.lookAt(0.5, 0.25, -1.4)
      this.pulsar?.update({ elapsed, delta, camera: this.camera })
      const statePulse = this.authState === "success" ? 0.34 : this.authState === "error" ? -0.14 : 0
      this.postProcessing?.setPulse(Math.max(0, (this.pulsar?.getPulse() ?? 0) + statePulse))
      if (this.postProcessing) this.postProcessing.render()
      else this.renderer.render(this.scene, this.camera)
      this.measuredFrames += 1
      this.evaluatePerformance()
    }
    this.animationFrame = requestAnimationFrame(this.animate)
  }

  private createPulsar() {
    if (this.pulsar) this.scene.remove(this.pulsar.group)
    this.pulsar?.destroy()
    this.pulsar = new Pulsar(pulsarQuality(this.quality.level))
    this.scene.add(this.pulsar.group)
  }

  private evaluatePerformance() {
    if (this.qualityMeasured || performance.now() - this.performanceStartedAt < 4000) return
    this.qualityMeasured = true
    const fps = (this.measuredFrames * 1000) / (performance.now() - this.performanceStartedAt)
    const downgraded = SceneQualityManager.downgrade(this.quality, fps)
    if (!downgraded) return
    this.quality = downgraded
    this.createPulsar()
    this.postProcessing?.dispose()
    this.postProcessing = this.renderer && downgraded.bloom ? new PulsarPostProcessing(this.renderer, this.scene, this.camera, pulsarQuality(downgraded.level).bloomStrength, pulsarQuality(downgraded.level).grain) : null
    this.resize()
  }
}
