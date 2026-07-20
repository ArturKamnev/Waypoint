import "server-only"

const LOCAL_SITE_URL = "http://localhost:3000"
const VERCEL_HOST_PATTERN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)*vercel\.app$/i

function isProduction(environment: NodeJS.ProcessEnv) {
  return environment.NODE_ENV === "production" || environment.VERCEL_ENV === "production"
}

function toSafeOrigin(value: string | undefined, production: boolean) {
  if (!value) return null

  try {
    const url = new URL(value)
    const isLocalhost = url.hostname === "localhost" || url.hostname === "127.0.0.1"
    if (
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      (production && (url.protocol !== "https:" || isLocalhost))
    ) {
      return null
    }
    return url.origin
  } catch {
    return null
  }
}

/** Canonical public origin for Supabase redirects; production never uses localhost. */
export function getSiteUrl(environment: NodeJS.ProcessEnv = process.env) {
  const production = isProduction(environment)
  const configuredUrl = toSafeOrigin(environment.NEXT_PUBLIC_SITE_URL, production)
  if (configuredUrl) return configuredUrl

  const vercelHost = environment.VERCEL_URL?.trim()
  if (vercelHost && VERCEL_HOST_PATTERN.test(vercelHost)) return `https://${vercelHost}`

  if (!production) return LOCAL_SITE_URL

  throw new Error("NEXT_PUBLIC_SITE_URL must be set to an HTTPS origin in production.")
}

export function getAuthCallbackUrl(next: string) {
  const callbackUrl = new URL("/auth/callback", getSiteUrl())
  callbackUrl.searchParams.set("next", next)
  return callbackUrl.toString()
}
