export type AuthVisualState = "idle" | "formFocused" | "submitting" | "success" | "error"
const eventName = "waypoint:auth-visual-state"
export function setAuthVisualState(state: AuthVisualState) { window.dispatchEvent(new CustomEvent<AuthVisualState>(eventName, { detail: state })) }
export function subscribeAuthVisualState(listener: (state: AuthVisualState) => void) { const handler = (event: Event) => listener((event as CustomEvent<AuthVisualState>).detail); window.addEventListener(eventName, handler); return () => window.removeEventListener(eventName, handler) }
