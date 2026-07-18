"use client"

import { useEffect, useState } from "react"

import type { AuthMode } from "../auth-mode"

type BackgroundKind = "black-hole" | "pulsar"

const backgroundForMode: Record<AuthMode, BackgroundKind> = {
  login: "black-hole",
  register: "pulsar",
  recovery: "black-hole",
}

const imageSources: Record<BackgroundKind, { desktop: string; mobile: string }> = {
  "black-hole": {
    desktop: "/auth/auth-black-hole-desktop",
    mobile: "/auth/auth-black-hole-mobile",
  },
  pulsar: {
    desktop: "/auth/auth-pulsar-desktop",
    mobile: "/auth/auth-pulsar-mobile",
  },
}

export function AuthBackgroundMedia({ mode }: { mode: AuthMode }) {
  const requestedBackground = backgroundForMode[mode]
  const [loaded, setLoaded] = useState<Record<BackgroundKind, boolean>>({
    "black-hole": false,
    pulsar: false,
  })
  const [visibleBackground, setVisibleBackground] = useState<BackgroundKind>(requestedBackground)
  const [shouldPreloadAlternate, setShouldPreloadAlternate] = useState(false)
  const activeBackground = loaded[requestedBackground] ? requestedBackground : visibleBackground

  useEffect(() => {
    if (!loaded[requestedBackground]) return
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number
      cancelIdleCallback?: (handle: number) => void
    }

    if (idleWindow.requestIdleCallback) {
      const handle = idleWindow.requestIdleCallback(() => setShouldPreloadAlternate(true), {
        timeout: 1200,
      })
      return () => idleWindow.cancelIdleCallback?.(handle)
    }

    const timeout = window.setTimeout(() => setShouldPreloadAlternate(true), 300)
    return () => window.clearTimeout(timeout)
  }, [loaded, requestedBackground])

  function markLoaded(kind: BackgroundKind, isRequested: boolean) {
    setLoaded((current) => (current[kind] ? current : { ...current, [kind]: true }))
    if (isRequested) setVisibleBackground(kind)
  }

  return (
    <div className="auth-background-media absolute inset-0 z-0" aria-hidden="true">
      {shouldPreloadAlternate || requestedBackground === "black-hole" ? (
        <BackgroundLayer
          kind="black-hole"
          active={activeBackground === "black-hole"}
          eager={requestedBackground === "black-hole"}
          onLoad={markLoaded}
        />
      ) : null}
      {shouldPreloadAlternate || requestedBackground === "pulsar" ? (
        <BackgroundLayer
          kind="pulsar"
          active={activeBackground === "pulsar"}
          eager={requestedBackground === "pulsar"}
          onLoad={markLoaded}
        />
      ) : null}
    </div>
  )
}

function BackgroundLayer({
  kind,
  active,
  eager,
  onLoad,
}: {
  kind: BackgroundKind
  active: boolean
  eager: boolean
  onLoad: (kind: BackgroundKind, isRequested: boolean) => void
}) {
  const source = imageSources[kind]
  return (
    <picture
      className={`auth-background-layer auth-background-layer-${kind} ${active ? "is-active" : ""}`}
    >
      <source media="(max-width: 767px)" srcSet={`${source.mobile}.avif`} type="image/avif" />
      <source media="(max-width: 767px)" srcSet={`${source.mobile}.webp`} type="image/webp" />
      <source srcSet={`${source.desktop}.avif`} type="image/avif" />
      <source srcSet={`${source.desktop}.webp`} type="image/webp" />
      <img
        src={`${source.desktop}.webp`}
        width={2560}
        height={1440}
        alt=""
        decoding="async"
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        onLoad={() => onLoad(kind, eager)}
      />
    </picture>
  )
}
