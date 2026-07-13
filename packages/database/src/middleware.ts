import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"

import { parsePublicEnvironment } from "./env"
import type { Database } from "./types"

export function createMiddlewareSupabaseClient(request: NextRequest) {
  const env = parsePublicEnvironment(process.env)
  let response = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet, headers) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
          Object.entries(headers).forEach(([key, value]) => {
            response.headers.set(key, value)
          })
        },
      },
    },
  )

  return { supabase, getResponse: () => response }
}

export async function refreshAuthSession(request: NextRequest) {
  const { supabase, getResponse } = createMiddlewareSupabaseClient(request)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return { user, response: getResponse() }
}
