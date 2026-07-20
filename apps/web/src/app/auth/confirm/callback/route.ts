import type { NextRequest } from "next/server"

import { handleAuthCallback } from "@/features/auth/callback"

/** Legacy URL retained for already-issued emails. New emails use `/auth/callback`. */
export async function GET(request: NextRequest) {
  return handleAuthCallback(request)
}
