import { NextResponse, type NextRequest } from "next/server"

import { parseServerEnvironment } from "@learn2future/database"
import { createMiddlewareSupabaseClient } from "@learn2future/database/middleware"

import { getSafeRedirectPath } from "@/features/auth/result"

const allowedOtpTypes = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
] as const
type AllowedOtpType = (typeof allowedOtpTypes)[number]

function isAllowedOtpType(value: string | null): value is AllowedOtpType {
  return value !== null && allowedOtpTypes.some((type) => type === value)
}

export async function GET(request: NextRequest) {
  const env = parseServerEnvironment(process.env)
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get("code")
  const tokenHash = requestUrl.searchParams.get("token_hash")
  const type = requestUrl.searchParams.get("type")
  const next = getSafeRedirectPath(requestUrl.searchParams.get("next"))
  const { supabase, getResponse } = createMiddlewareSupabaseClient(request)

  let error: unknown = null

  if (code) {
    const result = await supabase.auth.exchangeCodeForSession(code)
    error = result.error
  } else if (tokenHash && isAllowedOtpType(type)) {
    const result = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
    error = result.error
  } else {
    error = new Error("Missing confirmation parameters")
  }

  if (error) {
    return withSessionCookies(
      getResponse(),
      NextResponse.redirect(new URL("/auth/confirm?status=error", env.APP_URL)),
    )
  }

  return withSessionCookies(getResponse(), NextResponse.redirect(new URL(next, env.APP_URL)))
}

function withSessionCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie))
  return target
}
