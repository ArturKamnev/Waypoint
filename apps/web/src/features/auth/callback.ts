import { NextResponse, type NextRequest } from "next/server"

import { createMiddlewareSupabaseClient } from "@learn2future/database/middleware"

import { getSafeRedirectPath } from "./result"
import { getSiteUrl } from "./site-url"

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

function copySessionCookies(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie))
  return target
}

/** Handles both Supabase PKCE `code` links and token-hash email links. */
export async function handleAuthCallback(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get("code")
  const tokenHash = requestUrl.searchParams.get("token_hash")
  const type = requestUrl.searchParams.get("type")
  const recoveryFlow = type === "recovery"
  const next = getSafeRedirectPath(
    requestUrl.searchParams.get("next"),
    recoveryFlow ? "/auth/update-password" : "/dashboard",
  )
  const { supabase, getResponse } = createMiddlewareSupabaseClient(request)

  const error = code
    ? (await supabase.auth.exchangeCodeForSession(code)).error
    : tokenHash && isAllowedOtpType(type)
      ? (await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error
      : new Error("Missing confirmation parameters")

  const siteUrl = getSiteUrl()
  if (error) {
    return copySessionCookies(
      getResponse(),
      NextResponse.redirect(new URL("/auth/confirm?status=error", siteUrl)),
    )
  }

  return copySessionCookies(getResponse(), NextResponse.redirect(new URL(next, siteUrl)))
}
