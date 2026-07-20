import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from "./config"

export const localeCookieOptions = {
  httpOnly: false,
  maxAge: LOCALE_COOKIE_MAX_AGE,
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
}

/** For the browser only. Server writes must use setCurrentLocale. */
export function serializeLocaleCookie(locale: Locale, secure: boolean): string {
  return `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure ? "; Secure" : ""}`
}
