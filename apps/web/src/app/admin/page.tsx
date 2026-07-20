import Link from "next/link"

import { Button } from "@learn2future/ui/components/ui/button"

import { AdminPage } from "@/features/admin/components/page"
import { getAdminDashboard } from "@/features/admin/repository"
import { getMessages } from "@/features/presentation/messages"
import { getCurrentLocale } from "@/i18n/server"

export default async function AdminOverviewPage() {
  const [{ metrics, activeConfig }, locale] = await Promise.all([getAdminDashboard(), getCurrentLocale()])
  const { admin: copy } = getMessages(locale)
  const data = (
    metrics && typeof metrics === "object" && !Array.isArray(metrics) ? metrics : {}
  ) as Record<string, string | number>
  const requests = Number(data.aiRequestsToday ?? 0)
  const successfulRequests = Number(data.aiSuccessToday ?? 0)
  const successPercent = requests > 0 ? Math.round((successfulRequests / requests) * 100) : 0
  const errors = Number(data.errors24h ?? data.aiFailureToday ?? 0)
  const values = [
    ["users", data.users ?? 0],
    ["projects", data.projects ?? 0],
    ["aiRequestsToday", requests],
    ["successfulRequests", `${successPercent}%`],
    ["errors24h", errors],
    ["fallbackToday", data.fallbackToday ?? 0],
  ] as const
  const metricLabels: Record<(typeof values)[number][0], string> = {
    users: copy.users,
    projects: copy.projects,
    aiRequestsToday: copy.aiRequestsToday,
    successfulRequests: copy.successfulRequests,
    errors24h: copy.errors24h,
    fallbackToday: copy.fallbackToday,
  }

  return (
    <AdminPage
      title={copy.overview}
      description={copy.keyMetrics}
    >
      <section
        className="grid divide-y divide-border/70 border-y border-border/70 sm:grid-cols-2 sm:divide-x sm:divide-y-0 xl:grid-cols-6"
        aria-label={copy.keyMetrics}
      >
        {values.map(([key, value]) => (
          <div key={key} className="min-w-0 px-4 py-4 first:pl-0 sm:first:pl-4 xl:first:pl-0">
            <p className="text-xs leading-5 text-muted-foreground">{metricLabels[key]}</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">{String(value)}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-8 border-b border-border/70 pb-8 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <section aria-labelledby="attention-heading">
          <h2 id="attention-heading" className="text-base font-semibold">
            {copy.attention}
          </h2>
          <div className="mt-3 border-t border-border/70">
            <div className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="text-sm font-medium">
                  {errors
                    ? copy.mentorRequestErrors
                    : copy.noCriticalProblems}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {errors
                    ? copy.errorsLast24h.replace("{count}", String(errors))
                    : copy.monitorRequestLog}
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/ai/requests">{copy.openRequests}</Link>
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 py-4">
              <div>
                <p className="text-sm font-medium">{copy.mentorConfiguration}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {activeConfig
                    ? copy.activeVersion.replace("{version}", String(activeConfig.version))
                    : copy.environmentConfiguration}
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/ai">{copy.openSettings}</Link>
              </Button>
            </div>
          </div>
        </section>

        <section aria-labelledby="quick-links-heading">
          <h2 id="quick-links-heading" className="text-base font-semibold">
            {copy.quickLinks}
          </h2>
          <nav className="mt-3 flex flex-col items-start gap-2" aria-label={copy.quickLinks}>
            <Link
              className="text-sm text-primary underline-offset-4 hover:underline"
              href="/admin/users"
            >
              {copy.users}
            </Link>
            <Link
              className="text-sm text-primary underline-offset-4 hover:underline"
              href="/admin/audit"
            >
              {copy.audit}
            </Link>
            <Link
              className="text-sm text-primary underline-offset-4 hover:underline"
              href="/admin/system"
            >
              {copy.system}
            </Link>
          </nav>
        </section>
      </div>
    </AdminPage>
  )
}
