"use client"

import { useState, useTransition } from "react"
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
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
          {error ? <FormFeedback status="error" message={error} /> : null}
          <div className="space-y-2">
            <Label htmlFor="profile-email">Email</Label>
            <Input
              id="profile-email"
              value={email}
              disabled
              aria-describedby="profile-email-description"
            />
            <p id="profile-email-description" className="text-xs text-muted-foreground">
              Изменение email появится в отдельном этапе безопасности аккаунта.
            </p>
          </div>
          <FormField
            control={form.control}
            name="displayName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Имя</FormLabel>
                <FormControl>
                  <Input autoComplete="name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
          <Button type="submit" disabled={pending || !form.formState.isDirty}>
            {pending ? "Сохраняем…" : "Сохранить изменения"}
          </Button>
        </form>
      </Form>

      <div className="border-t pt-6">
        <h2 className="text-balance text-base font-semibold">Сеанс</h2>
        <p className="mt-1 text-pretty text-sm text-muted-foreground">
          Выход завершит текущий сеанс на этом устройстве.
        </p>
        <form action={signOutAction} className="mt-4">
          <Button type="submit" variant="outline">
            Выйти из аккаунта
          </Button>
        </form>
      </div>
    </div>
  )
}
