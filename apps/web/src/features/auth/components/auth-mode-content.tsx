"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"

import { Button } from "@learn2future/ui/components/ui/button"

import type { AuthMode } from "../auth-mode"
import { AuthCard } from "./auth-card"
import { ForgotPasswordForm } from "./forgot-password-form"
import { SignInForm } from "./sign-in-form"
import { SignUpForm } from "./sign-up-form"
import { useAuthExperience } from "./auth-experience-shell"

type Completion = "registration" | "recovery" | null

export function AuthModeContent({ nextPath }: { nextPath?: string }) {
  const { mode, setMode, copy } = useAuthExperience()
  const [renderedMode, setRenderedMode] = useState<AuthMode>(mode)
  const [isLeaving, setIsLeaving] = useState(false)
  const [email, setEmail] = useState("")
  const [displayName, setDisplayName] = useState("")
  const [completion, setCompletion] = useState<Completion>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [contentHeight, setContentHeight] = useState<number | null>(null)

  useLayoutEffect(() => {
    const contentElement = contentRef.current
    if (!contentElement) return
    const observer = new ResizeObserver(() => setContentHeight(contentElement.offsetHeight))
    observer.observe(contentElement)
    setContentHeight(contentElement.offsetHeight)
    return () => observer.disconnect()
  }, [completion, renderedMode])

  useEffect(() => {
    if (mode === renderedMode) return
    const leaveTimeout = window.setTimeout(() => setIsLeaving(true), 0)
    const swapTimeout = window.setTimeout(() => {
      setRenderedMode(mode)
      setIsLeaving(false)
    }, 150)
    return () => {
      window.clearTimeout(leaveTimeout)
      window.clearTimeout(swapTimeout)
    }
  }, [mode, renderedMode])

  function changeMode(nextMode: AuthMode) {
    setCompletion(null)
    setMode(nextMode)
  }

  const content = completion ? (
    <AuthCompletion type={completion} email={email} onReturn={() => changeMode("login")} />
  ) : renderedMode === "register" ? (
    <AuthCard
      title={copy.createAccount}
      description={copy.createAccountDescription}
      footer={
        <ModeSwitch
          prompt={copy.hasAccount}
          action={copy.signIn}
          onClick={() => changeMode("login")}
        />
      }
    >
      <SignUpForm
        initialEmail={email}
        initialDisplayName={displayName}
        onEmailChange={setEmail}
        onDisplayNameChange={setDisplayName}
        onConfirmation={() => setCompletion("registration")}
      />
    </AuthCard>
  ) : renderedMode === "recovery" ? (
    <AuthCard
      title={copy.recoverAccess}
      description={copy.recoverAccessDescription}
      footer={
        <ModeSwitch
          prompt={copy.rememberedPassword}
          action={copy.backToSignIn}
          onClick={() => changeMode("login")}
        />
      }
    >
      <ForgotPasswordForm
        initialEmail={email}
        onEmailChange={setEmail}
        onSent={() => setCompletion("recovery")}
      />
    </AuthCard>
  ) : (
    <AuthCard
      title={copy.welcome}
      description={copy.welcomeDescription}
      footer={
        <ModeSwitch
          prompt={copy.noAccount}
          action={copy.createAccount}
          onClick={() => changeMode("register")}
        />
      }
    >
      <div className="space-y-4">
        <SignInForm nextPath={nextPath} initialEmail={email} onEmailChange={setEmail} />
        <Button
          type="button"
          variant="link"
          className="w-full"
          onClick={() => changeMode("recovery")}
        >
          {copy.forgotPassword}
        </Button>
      </div>
    </AuthCard>
  )

  return (
    <div className="auth-mode-frame" style={contentHeight ? { height: contentHeight } : undefined}>
      <div
        ref={contentRef}
        className={`auth-mode-content ${isLeaving ? "is-leaving" : ""}`}
        key={`${renderedMode}-${completion ?? "form"}`}
      >
        {content}
      </div>
    </div>
  )
}

function ModeSwitch({
  prompt,
  action,
  onClick,
}: {
  prompt: string
  action: string
  onClick: () => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-1 text-sm">
      <span className="text-muted-foreground">{prompt}</span>
      <Button type="button" variant="link" className="h-auto px-1 py-0" onClick={onClick}>
        {action}
      </Button>
    </div>
  )
}

function AuthCompletion({
  type,
  email,
  onReturn,
}: {
  type: Exclude<Completion, null>
  email: string
  onReturn: () => void
}) {
  const { copy } = useAuthExperience()
  const registration = type === "registration"
  return (
    <AuthCard
      title={registration ? copy.checkEmail : copy.recoveryEmailSent}
      description={registration ? copy.confirmationDescription : copy.recoveryDescription}
      footer={
        <Button type="button" variant="link" className="h-auto py-0" onClick={onReturn}>
          {copy.backToSignIn}
        </Button>
      }
    >
      <p className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm leading-6 text-slate-300">
        {registration ? copy.openEmailConfirmation : copy.openEmailRecovery}
        {email ? ` ${email}` : ""}
      </p>
    </AuthCard>
  )
}
