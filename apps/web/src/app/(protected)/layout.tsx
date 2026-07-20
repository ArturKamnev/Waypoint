import type { ReactNode } from "react"
import { cookies, headers } from "next/headers"
import { listLearningProjects } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"
import { getCurrentUserProfile, requireUser } from "@/features/auth/server"
import { getAdminRoleForUser } from "@/features/admin/server"
import { AppShell } from "@/features/navigation/components/app-shell"
import { LocalePreference } from "@/features/presentation/components/locale-preference"
import { LOCALE_COOKIE, resolveLocale } from "@/features/presentation/locale"
import { getProjectNextAction } from "@/features/projects/next-action"

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard")
  const profile = await getCurrentUserProfile()
  const adminRole = await getAdminRoleForUser(user.id)
  const supabase = await createServerSupabaseClient()
  const [{ data: projects }, cookieStore, requestHeaders] = await Promise.all([
    listLearningProjects(supabase, user.id),
    cookies(),
    headers(),
  ])
  const locale = resolveLocale({
    cookie: cookieStore.get(LOCALE_COOKIE)?.value,
    profileLanguage: profile?.language,
    acceptLanguage: requestHeaders.get("accept-language"),
  })
  const activeProject = projects?.[0]
  const nextAction = activeProject ? await getProjectNextAction(activeProject.id, user.id) : null
  return (
    <AppShell
      displayName={profile?.displayName ?? "Пользователь"}
      email={user.email ?? "Эл. почта недоступна"}
      locale={locale}
      canOpenAdmin={Boolean(adminRole)}
      initialCollapsed={cookieStore.get("waypoint-sidebar-collapsed")?.value === "true"}
      project={
        activeProject && nextAction
          ? {
              id: activeProject.id,
              nextActionUrl: nextAction.url,
              hasAcceptedRoute:
                nextAction.kind === "open_first_stage" ||
                nextAction.kind === "continue_current_stage",
            }
          : null
      }
    >
      <LocalePreference locale={locale} />
      {children}
    </AppShell>
  )
}
