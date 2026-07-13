"use client"

import { createBrowserClient } from "@supabase/ssr"

import { parsePublicEnvironment } from "./env"
import type { Database } from "./types"

let browserClient: ReturnType<typeof createBrowserClient<Database>> | undefined

export function createBrowserSupabaseClient() {
  const env = parsePublicEnvironment({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  })

  browserClient ??= createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  )

  return browserClient
}
