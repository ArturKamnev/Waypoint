import "server-only"

import { createServerClient } from "@supabase/ssr"
import { createClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"

import { parseServerEnvironment } from "./env"
import type { Database } from "./types"

export async function createServerSupabaseClient() {
  const cookieStore = await cookies()
  const env = parseServerEnvironment(process.env)

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch {
            // Server Components cannot write cookies. A future auth proxy owns refresh writes.
          }
        },
      },
    },
  )
}

/** Creates the trusted server client used only by server-side infrastructure such as AI usage logging. */
export function createServiceSupabaseClient() {
  const env = parseServerEnvironment(process.env)
  if (!env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for trusted server operations.")
  }

  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
