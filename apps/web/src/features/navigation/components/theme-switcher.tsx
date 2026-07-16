"use client"

import { Monitor, Moon, Palette, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@learn2future/ui/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@learn2future/ui/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@learn2future/ui/components/ui/tooltip"

import { useHydrated } from "@/components/use-hydrated"

const themeLabels = {
  light: "Светлая",
  dark: "Тёмная",
  system: "Как в системе",
} as const

export function ThemeSwitcher({
  className,
  showLabel = false,
}: {
  className?: string
  showLabel?: boolean
}) {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const mounted = useHydrated()

  if (!mounted) return <span className="block size-9" aria-hidden="true" />

  const Icon = resolvedTheme === "dark" ? Moon : Sun
  const label = `Тема: ${themeLabels[(theme ?? "system") as keyof typeof themeLabels]}`

  function changeTheme(nextTheme: string) {
    const root = document.documentElement
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (!reducedMotion) root.classList.add("theme-transitioning")
    setTheme(nextTheme)
    window.setTimeout(() => root.classList.remove("theme-transitioning"), 260)
  }

  return (
    <TooltipProvider delayDuration={300}>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size={showLabel ? "default" : "icon"}
                className={className}
                aria-label={label}
              >
                {showLabel ? (
                  <Palette className="size-[17px]" aria-hidden="true" />
                ) : (
                  <Icon className="size-[18px]" aria-hidden="true" />
                )}
                {showLabel ? <span>Оформление</span> : null}
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>Изменить тему</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Оформление</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup value={theme ?? "system"} onValueChange={changeTheme}>
            <DropdownMenuRadioItem value="light">
              <ThemePreview theme="light" />
              <Sun className="size-[17px]" aria-hidden="true" /> Светлая
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark">
              <ThemePreview theme="dark" />
              <Moon className="size-[17px]" aria-hidden="true" /> Тёмная
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system">
              <ThemePreview theme="system" />
              <Monitor className="size-[17px]" aria-hidden="true" /> Как в системе
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </TooltipProvider>
  )
}

function ThemePreview({ theme }: { theme: "light" | "dark" | "system" }) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-5 w-7 shrink-0 overflow-hidden rounded border border-border ${theme === "light" ? "bg-[#f3f4f6]" : theme === "dark" ? "bg-[#252a33]" : "bg-[linear-gradient(90deg,#f3f4f6_50%,#252a33_50%)]"}`}
    >
      <span
        className={`m-1 h-1.5 w-3 rounded-sm ${theme === "dark" ? "bg-[#dce0e8]" : "bg-[#4d6faf]"}`}
      />
    </span>
  )
}
