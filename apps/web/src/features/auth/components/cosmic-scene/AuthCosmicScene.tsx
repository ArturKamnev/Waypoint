"use client"

import { useEffect, useRef, useState } from "react"
import { CosmicSceneEngine } from "./CosmicSceneEngine"
import { SceneQualityManager } from "./SceneQualityManager"
import { subscribeAuthVisualState } from "./auth-visual-state"

export default function AuthCosmicScene() {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas || failed) return

    const quality = SceneQualityManager.getProfile()
    if (quality.level === "static") return

    let engine: CosmicSceneEngine | null = null
    try {
      engine = new CosmicSceneEngine(canvas, { quality, onReady: () => setReady(true), onStaticFallback: () => window.setTimeout(() => setFailed(true), 0) })
      engine.start()
      const unsubscribe = subscribeAuthVisualState((state) => engine?.setAuthVisualState(state))
      const move = (event: PointerEvent) => { if (window.matchMedia("(max-width: 767px), (prefers-reduced-motion: reduce)").matches) return; engine?.setCursor((event.clientX / window.innerWidth - 0.5) * 2, (event.clientY / window.innerHeight - 0.5) * -2) }
      window.addEventListener("pointermove", move, { passive: true })
      const resizeObserver = new ResizeObserver(() => engine?.resize())
      resizeObserver.observe(container)
      return () => {
        resizeObserver.disconnect()
        unsubscribe()
        window.removeEventListener("pointermove", move)
        engine?.destroy()
      }
    } catch {
      // The poster remains visible; no browser, capability, or user data is exposed.
      console.info("Waypoint auth scene is unavailable; using the static poster.")
      engine?.destroy()
      window.setTimeout(() => setFailed(true), 0)
      return undefined
    }
  }, [failed])

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-auth-scene-status={ready && !failed ? "ready" : "fallback"}
      className="pointer-events-none absolute inset-0 z-[1]"
    >
      {!failed ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          tabIndex={-1}
          className="pointer-events-none absolute inset-0 size-full"
        />
      ) : null}
    </div>
  )
}
