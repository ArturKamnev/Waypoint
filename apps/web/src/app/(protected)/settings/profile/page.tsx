import type { Metadata } from "next"
import { Bell, BookOpen, LockKeyhole, Palette, UserRound } from "lucide-react"

import { Alert, AlertDescription } from "@learn2future/ui/components/ui/alert"

import { getCurrentUserProfile, requireUser } from "@/features/auth/server"
import { ThemeSwitcher } from "@/features/navigation/components/theme-switcher"
import { ProfileForm } from "@/features/profile/components/profile-form"
import { timezoneOptions } from "@/features/profile/schema"
import { getCurrentLocale } from "@/i18n/server"
import { formatDate } from "@/i18n"
import { getLearnerMessages } from "@/i18n/learner"

export const metadata: Metadata = { title: "Settings" }

const copy = {
  ru: {
    loadError: "Не удалось загрузить профиль. Обновите страницу или попробуйте позже.",
    settings: "Настройки",
    profile: "Профиль",
    appearance: "Внешний вид",
    learning: "Обучение",
    notifications: "Уведомления",
    security: "Безопасность",
    initials: "Инициалы",
    emailUnavailable: "Эл. почта недоступна",
    memberSince: "С нами с",
    intro:
      "Измените имя, язык материалов и часовой пояс. Эти данные используются во всём Waypoint.",
    appearanceDescription:
      "Выберите светлую, тёмную тему или режим как в системе. Изменение применяется сразу и сохраняется после обновления страницы.",
    notificationsDescription:
      "Напоминания об обучении пока не настроены в Waypoint. Когда они появятся, управление будет доступно здесь.",
  },
  en: {
    loadError: "We couldn't load your profile. Refresh the page or try again later.",
    settings: "Settings",
    profile: "Profile",
    appearance: "Appearance",
    learning: "Learning",
    notifications: "Notifications",
    security: "Security",
    initials: "Initials",
    emailUnavailable: "Email unavailable",
    memberSince: "Member since",
    intro:
      "Update your name, material language, and time zone. These details are used throughout Waypoint.",
    appearanceDescription:
      "Choose light, dark, or system appearance. The change applies immediately and remains after refreshing the page.",
    notificationsDescription:
      "Learning reminders are not configured in Waypoint yet. When they are available, you will manage them here.",
  },
} as const

export default async function ProfileSettingsPage() {
  const user = await requireUser("/settings/profile")
  const profile = await getCurrentUserProfile()
  const locale = await getCurrentLocale({ profileLanguage: profile?.language })
  const text = getLearnerMessages(locale).settings

  if (!profile)
    return (
      <Alert variant="destructive">
        <AlertDescription>{text.loadError}</AlertDescription>
      </Alert>
    )

  const timezone = timezoneOptions.find((option) => option === profile.timezone) ?? "UTC"
  const initials = profile.displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toLocaleUpperCase(locale === "en" ? "en-US" : "ru-RU")
  const registeredAt = formatDate(user.created_at, locale)

  return (
    <div className="grid gap-8 lg:grid-cols-[12rem_minmax(0,42rem)]">
      <aside className="h-fit space-y-1 lg:sticky lg:top-8">
        <p className="mb-3 text-sm font-medium text-muted-foreground">{text.settings}</p>
        <SettingLink icon={UserRound} label={text.profile} href="#profile" active />
        <SettingLink icon={Palette} label={text.appearance} href="#appearance" />
        <SettingLink icon={BookOpen} label={text.learning} href="#learning" />
        <SettingLink icon={Bell} label={text.notifications} href="#notifications" />
        <SettingLink icon={LockKeyhole} label={text.security} href="#security" />
      </aside>
      <div className="space-y-10">
        <header id="profile" className="scroll-mt-8 border-b border-border/70 pb-7">
          <div className="flex items-start gap-4">
            <div
              className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground"
              aria-label={`${text.initials}: ${initials || "P"}`}
            >
              {initials || "P"}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold tracking-tight">
                {profile.displayName}
              </h1>
              <p className="mt-1 truncate text-sm text-muted-foreground">
                {user.email ?? text.emailUnavailable}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {text.memberSince} {registeredAt}
              </p>
            </div>
          </div>
          <p className="mt-5 max-w-xl text-sm leading-6 text-muted-foreground">{text.intro}</p>
        </header>
        <ProfileForm
          email={user.email ?? text.emailUnavailable}
          locale={locale}
          initialValues={{ displayName: profile.displayName, language: profile.language, timezone }}
        />
        <section
          id="appearance"
          className="scroll-mt-8 border-t border-border/70 pt-7"
          aria-labelledby="appearance-heading"
        >
          <h2 id="appearance-heading" className="text-base font-semibold">
            {text.appearance}
          </h2>
          <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
            {text.appearanceDescription}
          </p>
          <div className="mt-4">
            <ThemeSwitcher showLabel locale={locale} />
          </div>
        </section>
        <section
          id="notifications"
          className="scroll-mt-8 border-t border-border/70 pt-7"
          aria-labelledby="notifications-heading"
        >
          <h2 id="notifications-heading" className="text-base font-semibold">
            {text.notifications}
          </h2>
          <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
            {text.notificationsDescription}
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
  icon: typeof UserRound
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
