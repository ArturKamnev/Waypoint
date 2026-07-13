import { safeParseServerEnvironment } from "@learn2future/database"
import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export function GET() {
  const environment = safeParseServerEnvironment(process.env)

  if (!environment.success) {
    return NextResponse.json(
      { status: "not-ready", checks: { configuration: "failed" } },
      { status: 503 },
    )
  }

  return NextResponse.json({ status: "ready", checks: { configuration: "ok" } }, { status: 200 })
}
