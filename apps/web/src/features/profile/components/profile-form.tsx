"use client"

import Link from "next/link"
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
import { updateProfileAction } from "../actions"
import { languageOptions, profileSchema, timezoneOptions, type ProfileValues } from "../schema"

export function ProfileForm({
  email,
  initialValues,
}: {
  email: string
  initialValues: ProfileValues
}) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: initialValues,
  })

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
      if (result.status === "error") {
        setError(result.message)
        return
      }

      toast.success(result.message)
      form.reset(values)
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
                Профиль
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Эти данные помогут сделать обращение в приложении более личным.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-email">Эл. почта</Label>
              <Input
                id="profile-email"
                value={email}
                disabled
                aria-describedby="profile-email-description"
              />
              <p id="profile-email-description" className="text-sm text-muted-foreground">
                Изменение электронной почты будет доступно в разделе безопасности.
              </p>
            </div>

            <FormField
              control={form.control}
              name="displayName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Как к вам обращаться</FormLabel>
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
                Предпочтения
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Выберите язык и часовой пояс для уведомлений и расписания.
              </p>
            </div>

            <FormField
              control={form.control}
              name="language"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Язык интерфейса</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Выберите язык" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {languageOptions.map((option) => (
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
                  <FormLabel>Часовой пояс</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Выберите часовой пояс" />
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
            {pending ? "Сохраняем…" : "Сохранить изменения"}
          </Button>
        </form>
      </Form>

      <section
        id="security"
        className="scroll-mt-8 border-t pt-6"
        aria-labelledby="profile-session-heading"
      >
        <h2 id="profile-session-heading" className="text-base font-semibold">
          Безопасность
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Электронная почта и пароль управляются через защищённые сценарии доступа.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button asChild type="button" variant="outline">
            <Link href="/auth/forgot-password">Восстановить доступ</Link>
          </Button>
          <form action={signOutAction}>
            <Button type="submit" variant="outline">
              Выйти из аккаунта
            </Button>
          </form>
        </div>
      </section>
    </div>
  )
}
