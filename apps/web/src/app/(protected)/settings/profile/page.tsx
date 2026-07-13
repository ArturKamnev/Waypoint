import type { Metadata } from "next"

import { getProfile } from "@learn2future/database"
import { createServerSupabaseClient } from "@learn2future/database/server"
import { Alert, AlertDescription } from "@learn2future/ui/components/ui/alert"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"

import { requireUser } from "@/features/auth/server"
import { ProfileForm } from "@/features/profile/components/profile-form"
import { timezoneOptions } from "@/features/profile/schema"

export const metadata: Metadata = { title: "Профиль" }

export default async function ProfileSettingsPage() {
  const user = await requireUser("/settings/profile")
  const supabase = await createServerSupabaseClient()
  const { data: profile, error } = await getProfile(supabase, user.id)

  if (error || !profile) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Не удалось загрузить профиль. Обновите страницу или повторите позже.
        </AlertDescription>
      </Alert>
    )
  }

  const timezone = timezoneOptions.find((option) => option === profile.timezone) ?? "UTC"

  return (
    <Card className="max-w-2xl shadow-sm">
      <CardHeader>
        <CardTitle>
          <h1 className="text-balance text-2xl">Профиль</h1>
        </CardTitle>
        <CardDescription className="text-pretty leading-6">
          Эти настройки будут использоваться для интерфейса и расписания обучения.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ProfileForm
          email={user.email ?? "Email недоступен"}
          initialValues={{
            displayName: profile.display_name ?? "Пользователь",
            language: profile.language === "en" ? "en" : "ru",
            timezone,
          }}
        />
      </CardContent>
    </Card>
  )
}
