export const authModes = ["login", "register", "recovery"] as const

export type AuthMode = (typeof authModes)[number]

export function getAuthMode(value: string | null | undefined): AuthMode {
  return authModes.includes(value as AuthMode) ? (value as AuthMode) : "login"
}
