import type { Metadata } from "next"
import { cookies, headers } from "next/headers"
import Link from "next/link"

import { listLearningProjects } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"
import { Button } from "@learn2future/ui/components/ui/button"
import { Progress } from "@learn2future/ui/components/ui/progress"

import { getCurrentUserProfile, requireUser } from "@/features/auth/server"
import { getProjectNextAction } from "@/features/projects/next-action"
import { LOCALE_COOKIE, resolveLocale } from "@/features/presentation/locale"
import { getMessages } from "@/features/presentation/messages"

export const metadata: Metadata = { title: "Dashboard" }

export default async function DashboardPage() {
  const user = await requireUser("/dashboard")
  const supabase = await createServerSupabaseClient()
  const [profile, { data: projects, error }, cookieStore, requestHeaders] = await Promise.all([
    getCurrentUserProfile(),
    listLearningProjects(supabase, user.id),
    cookies(),
    headers(),
  ])
  const locale = resolveLocale({
    cookie: cookieStore.get(LOCALE_COOKIE)?.value,
    profileLanguage: profile?.language,
    acceptLanguage: requestHeaders.get("accept-language"),
  })
  const copy = getMessages(locale).dashboard
  const name = profile?.displayName ?? copy.defaultName
  const project = projects?.[0]
  const nextAction = project ? await getProjectNextAction(project.id, user.id) : null

  if (error) {
    return <p className="max-w-3xl text-sm text-destructive" role="alert">{copy.loadError}</p>
  }

  return (
    <div className="mx-auto w-full max-w-[62rem] py-6 sm:py-8 lg:py-10">
      <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-[2rem]">
        {copy.greeting}, {name}
      </h1>
      {!project || !nextAction ? (
        <section className="mt-6 max-w-2xl space-y-6">
          <p className="text-pretty text-base leading-7 text-muted-foreground">{copy.emptyDescription}</p>
          <Button asChild className="min-h-10"><Link href="/projects/new">{copy.createDirection}</Link></Button>
          <p className="text-sm text-muted-foreground">
            {copy.existingDirection} <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/projects">{copy.openLearning}</Link>
          </p>
          <p className="pt-4 text-sm text-muted-foreground">{copy.steps}</p>
        </section>
      ) : (
        <section className="mt-8 max-w-3xl space-y-5" aria-labelledby="continue-title">
          <h2 id="continue-title" className="text-xl font-semibold tracking-tight">{copy.continueLearning}</h2>
          <div className="space-y-2">
            <p className="text-lg font-medium">{project.title}</p>
            {nextAction.stageTitle ? <p className="text-sm text-muted-foreground">{nextAction.stageTitle}</p> : null}
            {nextAction.totalStages ? (
              <>
                <p className="text-sm text-muted-foreground">
                  {copy.stage} {Math.min((nextAction.completedStages ?? 0) + 1, nextAction.totalStages)} {copy.of} {nextAction.totalStages} · {copy.completed} {project.progress_percent}%
                </p>
                <Progress value={project.progress_percent} aria-label={`${copy.completed} ${project.progress_percent}%`} />
              </>
            ) : <p className="text-sm text-muted-foreground">{nextAction.description}</p>}
          </div>
          {nextAction.available ? <Button asChild className="min-h-10"><Link href={nextAction.url}>{nextAction.label}</Link></Button> : <Button className="min-h-10" disabled>{nextAction.label}</Button>}
          {projects && projects.length > 1 ? <Link className="block text-sm text-muted-foreground underline-offset-4 hover:underline" href="/projects">{copy.allDirections}</Link> : null}
        </section>
      )}
    </div>
  )
}
