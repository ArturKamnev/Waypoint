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
  const { mode, setMode } = useAuthExperience()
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
      title="Создать аккаунт"
      description="Начните путь к своей учебной цели."
      footer={
        <ModeSwitch prompt="Уже есть аккаунт?" action="Войти" onClick={() => changeMode("login")} />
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
      title="Восстановить доступ"
      description="Отправим одноразовую ссылку на адрес, связанный с аккаунтом."
      footer={
        <ModeSwitch
          prompt="Вспомнили пароль?"
          action="Вернуться ко входу"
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
      title="Добро пожаловать"
      description="Войдите, чтобы продолжить обучение."
      footer={
        <ModeSwitch
          prompt="Нет аккаунта?"
          action="Создать аккаунт"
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
          Восстановить доступ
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
  const isRegistration = type === "registration"
  return (
    <AuthCard
      title={isRegistration ? "Проверьте почту" : "Письмо отправлено"}
      description={
        isRegistration
          ? `Мы отправили ссылку для подтверждения на ${email || "указанный адрес"}.`
          : `Если аккаунт существует, ссылка для восстановления уже отправлена на ${email || "указанный адрес"}.`
      }
      footer={
        <Button type="button" variant="link" className="h-auto py-0" onClick={onReturn}>
          Вернуться ко входу
        </Button>
      }
    >
      <p className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm leading-6 text-slate-300">
        {isRegistration
          ? "Откройте письмо и подтвердите адрес, чтобы продолжить."
          : "Откройте письмо и перейдите по одноразовой ссылке, чтобы задать новый пароль."}
      </p>
    </AuthCard>
  )
}
