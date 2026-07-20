"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@learn2future/ui/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@learn2future/ui/components/ui/form"
import { Input } from "@learn2future/ui/components/ui/input"
import { Label } from "@learn2future/ui/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@learn2future/ui/components/ui/select"

import { signOutAction } from "@/features/auth/actions"
import { FormFeedback } from "@/features/auth/components/form-feedback"
import type { Locale } from "@/features/presentation/locale"
import { updateProfileAction } from "../actions"
import { getLanguageOptions, profileSchema, timezoneOptions, type ProfileValues } from "../schema"

const copy = {
  ru: {
    profile: "Профиль",
    profileDescription: "Эти данные помогут сделать обращение в приложении более личным.",
    email: "Эл. почта",
    emailDescription: "Изменение электронной почты будет доступно в разделе безопасности.",
    name: "Как к вам обращаться",
    preferences: "Предпочтения",
    preferencesDescription: "Выберите язык и часовой пояс для уведомлений и расписания.",
    language: "Язык интерфейса",
    selectLanguage: "Выберите язык",
    timezone: "Часовой пояс",
    selectTimezone: "Выберите часовой пояс",
    saving: "Сохраняем…",
    save: "Сохранить изменения",
    security: "Безопасность",
    securityDescription:
      "Электронная почта и пароль управляются через защищённые сценарии доступа.",
    recover: "Восстановить доступ",
    signOut: "Выйти из аккаунта",
  },
  en: {
    profile: "Profile",
    profileDescription: "These details help make the app feel more personal.",
    email: "Email",
    emailDescription: "Changing your email will be available in the security section.",
    name: "What should we call you?",
    preferences: "Preferences",
    preferencesDescription: "Choose the language and time zone for notifications and scheduling.",
    language: "Interface language",
    selectLanguage: "Choose a language",
    timezone: "Time zone",
    selectTimezone: "Choose a time zone",
    saving: "Saving…",
    save: "Save changes",
    security: "Security",
    securityDescription: "Email and password are managed through secure access flows.",
    recover: "Recover access",
    signOut: "Sign out",
  },
} as const

export function ProfileForm({
  email,
  initialValues,
  locale,
}: {
  email: string
  initialValues: ProfileValues
  locale: Locale
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: initialValues,
  })
  const text = copy[locale]

  useEffect(() => {
    const warnBeforeExit = (event: BeforeUnloadEvent) => {
      if (!form.formState.isDirty) return
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warnBeforeExit)
    return () => window.removeEventListener("beforeunload", warnBeforeExit)
  }, [form.formState.isDirty])

  function onSubmit(values: ProfileValues) {
    setError(null)
    startTransition(async () => {
      const result = await updateProfileAction(values)
      if (result.status === "error") return setError(result.message)
      toast.success(result.message)
      form.reset(values)
      router.refresh()
    })
  }

  return (
    <div className="space-y-8">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
          {error ? <FormFeedback status="error" message={error} /> : null}
          <section className="space-y-5" aria-labelledby="profile-details-heading">
            <div>
              <h2 id="profile-details-heading" className="text-base font-semibold">
                {text.profile}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{text.profileDescription}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-email">{text.email}</Label>
              <Input
                id="profile-email"
                value={email}
                disabled
                aria-describedby="profile-email-description"
              />
              <p id="profile-email-description" className="text-sm text-muted-foreground">
                {text.emailDescription}
              </p>
            </div>
            <FormField
              control={form.control}
              name="displayName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{text.name}</FormLabel>
                  <FormControl>
                    <Input autoComplete="name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </section>
          <section
            id="learning"
            className="scroll-mt-8 space-y-5 border-t pt-6"
            aria-labelledby="profile-preferences-heading"
          >
            <div>
              <h2 id="profile-preferences-heading" className="text-base font-semibold">
                {text.preferences}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{text.preferencesDescription}</p>
            </div>
            <FormField
              control={form.control}
              name="language"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{text.language}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={text.selectLanguage} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {getLanguageOptions(locale).map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="timezone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{text.timezone}</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={text.selectTimezone} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {timezoneOptions.map((timezone) => (
                        <SelectItem key={timezone} value={timezone}>
                          {timezone}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </section>
          <Button type="submit" disabled={pending || !form.formState.isDirty}>
            {pending ? text.saving : text.save}
          </Button>
        </form>
      </Form>
      <section
        id="security"
        className="scroll-mt-8 border-t pt-6"
        aria-labelledby="profile-session-heading"
      >
        <h2 id="profile-session-heading" className="text-base font-semibold">
          {text.security}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{text.securityDescription}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button asChild type="button" variant="outline">
            <Link href="/auth/forgot-password">{text.recover}</Link>
          </Button>
          <form action={signOutAction}>
            <Button type="submit" variant="outline">
              {text.signOut}
            </Button>
          </form>
        </div>
      </section>
    </div>
  )
}
