"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState, useTransition } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@learn2future/ui/components/ui/button"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@learn2future/ui/components/ui/form"
import { Input } from "@learn2future/ui/components/ui/input"
import { Label } from "@learn2future/ui/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@learn2future/ui/components/ui/select"

import { useSignOut } from "@/features/auth/components/use-sign-out"
import { FormFeedback } from "@/features/auth/components/form-feedback"
import type { Locale } from "@/features/presentation/locale"
import { getMessages } from "@/features/presentation/messages"
import { getLearnerMessages } from "@/i18n/learner"

import { updateProfileAction } from "../actions"
import { profileSchema, timezoneOptions, type ProfileValues } from "../schema"

export function ProfileForm({ email, initialValues, locale }: { email: string; initialValues: ProfileValues; locale: Locale }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const copy = getLearnerMessages(locale).profile
  const common = getMessages(locale).common
  const { pending: signOutPending, signOut } = useSignOut(locale)
  const resultCopy = getLearnerMessages(locale).errors
  const form = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: initialValues })

  useEffect(() => {
    const warnBeforeExit = (event: BeforeUnloadEvent) => {
      if (!form.formState.isDirty) return
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warnBeforeExit)
    return () => window.removeEventListener("beforeunload", warnBeforeExit)
  }, [form.formState.isDirty])

  function validationMessage(code: string | undefined) {
    if (code === "PROFILE_NAME_REQUIRED") return copy.nameRequired
    if (code === "PROFILE_NAME_TOO_LONG") return copy.nameTooLong
    if (code === "PROFILE_LANGUAGE_REQUIRED") return copy.languageRequired
    if (code === "PROFILE_TIMEZONE_REQUIRED") return copy.timezoneRequired
    return code
  }

  function onSubmit(values: ProfileValues) {
    setError(null)
    startTransition(async () => {
      const result = await updateProfileAction(values)
      if (result.status === "error") {
        setError(result.code === "PROFILE_VALIDATION" ? resultCopy.profileValidation : result.code === "PROFILE_SESSION" ? resultCopy.session : resultCopy.profileSaveFailed)
        return
      }
      toast.success(resultCopy.profileSaved)
      form.reset(values)
      router.refresh()
    })
  }

  return <div className="space-y-8"><Form {...form}><form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
    {error ? <FormFeedback status="error" message={error} /> : null}
    <section className="space-y-5" aria-labelledby="profile-details-heading"><div><h2 id="profile-details-heading" className="text-base font-semibold">{copy.profile}</h2><p className="mt-1 text-sm text-muted-foreground">{copy.profileDescription}</p></div>
      <div className="space-y-2"><Label htmlFor="profile-email">{copy.email}</Label><Input id="profile-email" value={email} disabled aria-describedby="profile-email-description" /><p id="profile-email-description" className="text-sm text-muted-foreground">{copy.emailDescription}</p></div>
      <FormField control={form.control} name="displayName" render={({ field, fieldState }) => <FormItem><FormLabel>{copy.name}</FormLabel><FormControl><Input autoComplete="name" {...field} /></FormControl>{fieldState.error ? <FormMessage>{validationMessage(fieldState.error.message)}</FormMessage> : null}</FormItem>} />
    </section>
    <section id="learning" className="scroll-mt-8 space-y-5 border-t pt-6" aria-labelledby="profile-preferences-heading"><div><h2 id="profile-preferences-heading" className="text-base font-semibold">{copy.preferences}</h2><p className="mt-1 text-sm text-muted-foreground">{copy.preferencesDescription}</p></div>
      <FormField control={form.control} name="language" render={({ field, fieldState }) => <FormItem><FormLabel>{copy.language}</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder={copy.selectLanguage} /></SelectTrigger></FormControl><SelectContent><SelectItem value="ru">{common.russian}</SelectItem><SelectItem value="en">{common.english}</SelectItem></SelectContent></Select>{fieldState.error ? <FormMessage>{validationMessage(fieldState.error.message)}</FormMessage> : null}</FormItem>} />
      <FormField control={form.control} name="timezone" render={({ field, fieldState }) => <FormItem><FormLabel>{copy.timezone}</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder={copy.selectTimezone} /></SelectTrigger></FormControl><SelectContent>{timezoneOptions.map((timezone) => <SelectItem key={timezone} value={timezone}>{timezone}</SelectItem>)}</SelectContent></Select>{fieldState.error ? <FormMessage>{validationMessage(fieldState.error.message)}</FormMessage> : null}</FormItem>} />
    </section><Button type="submit" disabled={pending || !form.formState.isDirty}>{pending ? copy.saving : copy.save}</Button>
  </form></Form>
  <section id="security" className="scroll-mt-8 border-t pt-6" aria-labelledby="profile-session-heading"><h2 id="profile-session-heading" className="text-base font-semibold">{copy.security}</h2><p className="mt-1 text-sm text-muted-foreground">{copy.securityDescription}</p><div className="mt-4 flex flex-wrap gap-3"><Button asChild type="button" variant="outline"><Link href="/auth/forgot-password">{copy.recover}</Link></Button><Button type="button" variant="outline" disabled={signOutPending} onClick={signOut}>{signOutPending ? "…" : copy.signOut}</Button></div></section>
  </div>
}
