import { Badge } from "@learn2future/ui/components/ui/badge"

import { AdminPage } from "@/features/admin/components/page"
import { getMessages } from "@/features/presentation/messages"
import { createServiceSupabaseClient } from "@learn2future/database/server"
import { getCurrentLocale } from "@/i18n/server"

export default async function AdminSystemPage() {
  const { admin: copy } = getMessages(await getCurrentLocale())
  const db = createServiceSupabaseClient()
  const [{ error: databaseError }, { count: failedEntities }] = await Promise.all([
    db.from("ai_requests").select("id", { head: true, count: "exact" }).limit(1),
    db.from("ai_requests").select("id", { head: true, count: "exact" }).eq("status", "error"),
  ])
  const isProduction = process.env.VERCEL_ENV === "production"

  return (
    <AdminPage
      title={copy.system}
      description={copy.systemDescription}
    >
      <dl className="divide-y divide-border/70 border-y border-border/70">
        <div className="grid gap-2 py-4 sm:grid-cols-[13rem_1fr]">
          <dt className="text-sm font-medium">{copy.deployment}</dt>
          <dd className="flex flex-wrap items-center gap-3 text-sm">
            <Badge variant="secondary">
              {isProduction ? copy.production : copy.preview}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {process.env.VERCEL_GIT_COMMIT_SHA ??
                process.env.RAILWAY_GIT_COMMIT_SHA ??
                copy.noData}
            </span>
          </dd>
        </div>
        <div className="grid gap-2 py-4 sm:grid-cols-[13rem_1fr]">
          <dt className="text-sm font-medium">{copy.database}</dt>
          <dd className="text-sm">
            <Badge variant={databaseError ? "destructive" : "secondary"}>
              {databaseError ? copy.unavailable : copy.available}
            </Badge>
          </dd>
        </div>
        <div className="grid gap-2 py-4 sm:grid-cols-[13rem_1fr]">
          <dt className="text-sm font-medium">{copy.mentorProviders}</dt>
          <dd className="space-y-1 text-sm text-muted-foreground">
            <p>OpenRouter: {process.env.OPENROUTER_API_KEY ? copy.connected : copy.notConnected}</p>
            <p>OpenAI: {process.env.OPENAI_API_KEY ? copy.connected : copy.notConnected}</p>
            <p>
              {copy.emergencyShutdown}:{" "}
              {process.env.AI_KILL_SWITCH === "true" ? copy.enabled : copy.disabled}
            </p>
          </dd>
        </div>
        <div className="grid gap-2 py-4 sm:grid-cols-[13rem_1fr]">
          <dt className="text-sm font-medium">{copy.requestErrors}</dt>
          <dd className="text-sm">{failedEntities ?? 0}</dd>
        </div>
      </dl>
      <p className="text-sm leading-6 text-muted-foreground">
        {copy.systemWarning}
      </p>
    </AdminPage>
  )
}
