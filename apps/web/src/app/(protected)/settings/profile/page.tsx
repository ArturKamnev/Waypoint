import type { Metadata } from "next"
import { Bell, BookOpen, LockKeyhole, Palette, UserCircle } from "lucide-react"

import { Alert, AlertDescription } from "@learn2future/ui/components/ui/alert"

import { getCurrentUserProfile, requireUser } from "@/features/auth/server"
import { ThemeSwitcher } from "@/features/navigation/components/theme-switcher"
import { ProfileForm } from "@/features/profile/components/profile-form"
import { timezoneOptions } from "@/features/profile/schema"

export const metadata: Metadata = { title: "Настройки" }

export default async function ProfileSettingsPage() {
  const user = await requireUser("/settings/profile")
  const profile = await getCurrentUserProfile()

  if (!profile) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Не удалось загрузить профиль. Обновите страницу или попробуйте позже.
        </AlertDescription>
      </Alert>
    )
  }

  const timezone = timezoneOptions.find((option) => option === profile.timezone) ?? "UTC"
  const initials = profile.displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toLocaleUpperCase("ru-RU")
  const registeredAt = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium" }).format(
    new Date(user.created_at),
  )

  return (
    <div className="grid gap-8 lg:grid-cols-[12rem_minmax(0,42rem)]">
      <aside className="h-fit space-y-1 lg:sticky lg:top-8">
        <p className="mb-3 text-sm font-medium text-muted-foreground">Настройки</p>
        <SettingLink icon={UserCircle} label="Профиль" href="#profile" active />
        <SettingLink icon={Palette} label="Внешний вид" href="#appearance" />
        <SettingLink icon={BookOpen} label="Обучение" href="#learning" />
        <SettingLink icon={Bell} label="Уведомления" href="#notifications" />
        <SettingLink icon={LockKeyhole} label="Безопасность" href="#security" />
      </aside>

      <div className="space-y-10">
        <header id="profile" className="scroll-mt-8 border-b border-border/70 pb-7">
          <div className="flex items-start gap-4">
            <div
              className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground"
              aria-label={`Инициалы: ${initials || "П"}`}
            >
              {initials || "П"}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold tracking-tight">
                {profile.displayName}
              </h1>
              <p className="mt-1 truncate text-sm text-muted-foreground">
                {user.email ?? "Эл. почта недоступна"}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">С нами с {registeredAt}</p>
            </div>
          </div>
          <p className="mt-5 max-w-xl text-sm leading-6 text-muted-foreground">
            Измените имя, язык материалов и часовой пояс. Эти данные используются во всём Waypoint.
          </p>
        </header>

        <ProfileForm
          email={user.email ?? "Эл. почта недоступна"}
          initialValues={{
            displayName: profile.displayName,
            language: profile.language,
            timezone,
          }}
        />

        <section
          id="appearance"
          className="scroll-mt-8 border-t border-border/70 pt-7"
          aria-labelledby="appearance-heading"
        >
          <h2 id="appearance-heading" className="text-base font-semibold">
            Внешний вид
          </h2>
          <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
            Выберите светлую, тёмную тему или режим как в системе. Изменение применяется сразу и
            сохраняется после обновления страницы.
          </p>
          <div className="mt-4">
            <ThemeSwitcher showLabel />
          </div>
        </section>

        <section
          id="notifications"
          className="scroll-mt-8 border-t border-border/70 pt-7"
          aria-labelledby="notifications-heading"
        >
          <h2 id="notifications-heading" className="text-base font-semibold">
            Уведомления
          </h2>
          <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
            Напоминания об обучении пока не настроены в Waypoint. Когда они появятся, управление
            будет доступно здесь.
          </p>
        </section>
      </div>
    </div>
  )
}

function SettingLink({
  icon: Icon,
  label,
  href,
  active = false,
}: {
  icon: typeof UserCircle
  label: string
  href: string
  active?: boolean
}) {
  return (
    <a
      href={href}
      className={`flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm transition-colors ${active ? "bg-accent font-medium" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"}`}
    >
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </a>
  )
}
