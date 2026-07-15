"use client"

import { useSyncExternalStore } from "react"

const subscribe = () => () => undefined

/** Returns false during SSR and hydration, then true without an effect-driven state update. */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
