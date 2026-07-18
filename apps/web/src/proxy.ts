import { type NextRequest, NextResponse } from "next/server"

import { isAlphaEmailAllowed, parseServerEnvironment } from "@learn2future/database"
import { refreshAuthSession } from "@learn2future/database/middleware"

import { getSafeRedirectPath } from "@/features/auth/result"

const protectedPaths = ["/dashboard", "/projects", "/settings", "/admin"]
const guestOnlyPaths = ["/auth", "/auth/sign-in", "/auth/sign-up", "/auth/forgot-password"]

function copySessionCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie))

  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = source.headers.get(header)
    if (value) target.headers.set(header, value)
  }

  return target
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const isProtected = protectedPaths.some((path) => pathname.startsWith(path))

  try {
    const { user, response } = await refreshAuthSession(request)

    if (user && !isAlphaEmailAllowed(parseServerEnvironment(process.env), user.email)) {
      return copySessionCookies(
        response,
        NextResponse.redirect(new URL("/auth/alpha-closed", request.url)),
      )
    }

    if (isProtected && !user) {
      const signInUrl = new URL("/auth", request.url)
      signInUrl.searchParams.set("mode", "login")
      signInUrl.searchParams.set("next", getSafeRedirectPath(pathname))
      return copySessionCookies(response, NextResponse.redirect(signInUrl))
    }

    if (user && guestOnlyPaths.includes(pathname)) {
      return copySessionCookies(response, NextResponse.redirect(new URL("/dashboard", request.url)))
    }

    return response
  } catch {
    if (isProtected) {
      const signInUrl = new URL("/auth", request.url)
      signInUrl.searchParams.set("mode", "login")
      signInUrl.searchParams.set("next", getSafeRedirectPath(pathname))
      return NextResponse.redirect(signInUrl)
    }

    return NextResponse.next({ request })
  }
}

export const config = {
  matcher: [
    "/auth/:path*",
    "/dashboard/:path*",
    "/projects/:path*",
    "/settings/:path*",
    "/admin/:path*",
  ],
}
