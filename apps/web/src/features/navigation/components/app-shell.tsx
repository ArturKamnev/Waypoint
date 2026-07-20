"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { useState } from "react"
import type { LucideIcon } from "lucide-react"
import {
  BookOpen,
  ChartNoAxesColumnIncreasing,
  Ellipsis,
  GraduationCap,
  House,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Route,
  Settings,
  Shield,
  UserRound,
} from "lucide-react"

import { Button } from "@learn2future/ui/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@learn2future/ui/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@learn2future/ui/components/ui/sheet"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@learn2future/ui/components/ui/tooltip"
import { cn } from "@learn2future/ui/lib/utils"

import { signOutAction } from "@/features/auth/actions"
import { LocaleSwitcher } from "@/features/presentation/components/locale-switcher"
import type { Locale } from "@/features/presentation/locale"

import { ThemeSwitcher } from "./theme-switcher"
import { WaypointLogo } from "./waypoint-logo"

interface AppShellProps {
  children: ReactNode
  displayName: string
  email: string
  locale: Locale
  canOpenAdmin?: boolean | undefined
  initialCollapsed?: boolean
  project?: { id: string; nextActionUrl: string; hasAcceptedRoute: boolean } | null
}

type NavigationItem = { href: string; label: string; icon: LucideIcon }

const shellCopy = {
  ru: {
    home: "Главная",
    learning: "Моё обучение",
    route: "Учебный маршрут",
    current: "Текущая тема",
    progress: "Прогресс",
    navigation: "Основная навигация",
    expand: "Развернуть меню",
    collapse: "Свернуть меню",
    userMenu: "Открыть меню пользователя",
    profile: "Профиль",
    settings: "Настройки",
    admin: "Административная панель",
    signOut: "Выйти",
    newDirection: "Новое направление",
    additionalNavigation: "Дополнительная навигация",
    skipToContent: "Перейти к содержанию",
    openNavigation: "Открыть навигацию",
    homeLink: "Waypoint: перейти на главную",
  },
  en: {
    home: "Home",
    learning: "My learning",
    route: "Learning route",
    current: "Current topic",
    progress: "Progress",
    navigation: "Main navigation",
    expand: "Expand menu",
    collapse: "Collapse menu",
    userMenu: "Open user menu",
    profile: "Profile",
    settings: "Settings",
    admin: "Admin center",
    signOut: "Sign out",
    newDirection: "New direction",
    additionalNavigation: "Additional navigation",
    skipToContent: "Skip to content",
    openNavigation: "Open navigation",
    homeLink: "Waypoint: go to home",
  },
} as const satisfies Record<Locale, Record<string, string>>

function CollapsedTooltip({
  label,
  enabled,
  children,
}: {
  label: string
  enabled: boolean
  children: ReactNode
}) {
  if (!enabled) return children

  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  )
}

/** A fixed 40px geometry slot: it centers the icon, never the SVG itself. */
function SidebarIconSlot({ icon: Icon, children }: { icon?: LucideIcon; children?: ReactNode }) {
  return (
    <span
      data-sidebar-icon-slot
      className="flex size-10 shrink-0 items-center justify-center"
      aria-hidden="true"
    >
      {Icon ? <Icon className="block size-[18px]" strokeWidth={1.8} /> : children}
    </span>
  )
}

function SidebarItem({
  icon,
  label,
  href,
  active = false,
  collapsed = false,
  disabled = false,
  onClick,
  variant = "default",
  testId,
}: {
  icon: LucideIcon
  label: string
  href?: string
  active?: boolean
  collapsed?: boolean
  disabled?: boolean
  onClick?: (() => void) | undefined
  variant?: "default" | "primary"
  testId?: string
}) {
  const className = cn(
    "flex h-10 w-full items-center rounded-md text-sm font-medium transition-colors duration-200",
    collapsed ? "mx-auto w-10 justify-center p-0" : "justify-start gap-2 px-0",
    variant === "primary"
      ? "bg-primary/12 text-primary hover:bg-primary/18"
      : active
        ? "bg-sidebar-accent text-foreground"
        : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
    disabled && "pointer-events-none opacity-50",
  )
  const content = (
    <>
      <SidebarIconSlot icon={icon} />
      {!collapsed ? <span className="min-w-0 truncate">{label}</span> : null}
    </>
  )

  const element =
    href && !disabled ? (
      <Link
        href={href}
        className={className}
        {...(onClick ? { onClick } : {})}
        aria-current={active ? "page" : undefined}
        aria-label={collapsed ? label : undefined}
        data-sidebar-item
        data-testid={testId}
      >
        {content}
      </Link>
    ) : (
      <button
        type="button"
        className={className}
        onClick={onClick}
        disabled={disabled}
        aria-label={collapsed ? label : undefined}
        data-sidebar-item
        data-testid={testId}
      >
        {content}
      </button>
    )

  return (
    <CollapsedTooltip label={label} enabled={collapsed}>
      {element}
    </CollapsedTooltip>
  )
}

function SidebarToggle({
  collapsed,
  locale,
  onToggle,
}: {
  collapsed: boolean
  locale: Locale
  onToggle: () => void
}) {
  const label = collapsed ? shellCopy[locale].expand : shellCopy[locale].collapse
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          className="size-10 shrink-0 rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
          aria-label={label}
          data-testid="sidebar-toggle"
        >
          <SidebarIconSlot icon={collapsed ? PanelLeftOpen : PanelLeftClose} />
        </Button>
      </TooltipTrigger>
      <TooltipContent side={collapsed ? "right" : "bottom"}>{label}</TooltipContent>
    </Tooltip>
  )
}

function Navigation({
  collapsed = false,
  locale,
  onNavigate,
  project,
}: {
  collapsed?: boolean
  locale: Locale
  onNavigate?: () => void
  project?: AppShellProps["project"]
}) {
  const pathname = usePathname()
  const copy = shellCopy[locale]
  const navigation: NavigationItem[] = [
    ...[
      { href: "/dashboard", label: copy.home, icon: House },
      { href: "/projects", label: copy.learning, icon: GraduationCap },
    ].map((item) =>
      item.href === "/projects" && project ? { ...item, href: `/projects/${project.id}` } : item,
    ),
    ...(project
      ? [{ href: `/projects/${project.id}/roadmap`, label: copy.route, icon: Route }]
      : []),
    ...(project?.hasAcceptedRoute
      ? [
          { href: project.nextActionUrl, label: copy.current, icon: BookOpen },
          {
            href: `/projects/${project.id}/roadmap`,
            label: copy.progress,
            icon: ChartNoAxesColumnIncreasing,
          },
        ]
      : []),
  ]

  return (
    <nav className="flex flex-col gap-1" aria-label={copy.navigation}>
      {navigation.map(({ href, label, icon }) => (
        <SidebarItem
          key={`${href}-${label}`}
          icon={icon}
          label={label}
          href={href}
          active={pathname === href || (href === "/projects" && pathname.startsWith("/projects/"))}
          collapsed={collapsed}
          onClick={onNavigate}
        />
      ))}
    </nav>
  )
}

function initials(name: string, locale: Locale) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")

  return letters.toLocaleUpperCase(locale === "en" ? "en-US" : "ru-RU") || "P"
}

function UserMenu({
  displayName,
  email,
  canOpenAdmin = false,
  collapsed = false,
  locale,
}: Omit<AppShellProps, "children"> & { collapsed?: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={cn(
            "flex h-10 w-full items-center rounded-md text-left transition-colors duration-200 hover:bg-sidebar-accent",
            collapsed ? "mx-auto w-10 justify-center p-0" : "justify-start gap-2 p-0",
          )}
          aria-label={shellCopy[locale].userMenu}
          data-testid="sidebar-user-menu"
        >
          <SidebarIconSlot>
            <span className="grid size-8 place-items-center rounded-full bg-muted text-[11px] font-medium text-muted-foreground">
              {initials(displayName, locale)}
            </span>
          </SidebarIconSlot>
          {!collapsed ? (
            <span className="min-w-0 flex-1 truncate text-sm">{displayName}</span>
          ) : null}
          {!collapsed ? (
            <Ellipsis className="mr-2 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side={collapsed ? "right" : "top"} className="w-64">
        <DropdownMenuLabel className="px-3 py-2.5">
          <span className="block truncate text-sm font-medium">{displayName}</span>
          <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
            {email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="h-[38px] px-2">
          <Link href="/settings/profile">
            <UserRound className="size-[17px]" aria-hidden="true" />
            {shellCopy[locale].profile}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="h-[38px] px-2">
          <Link href="/settings/profile">
            <Settings className="size-[17px]" aria-hidden="true" />
            {shellCopy[locale].settings}
          </Link>
        </DropdownMenuItem>
        <div className="px-1 py-1">
          <LocaleSwitcher locale={locale} />
          <ThemeSwitcher
            className="h-[38px] w-full justify-start px-2 [&_svg]:size-[17px]"
            showLabel
            locale={locale}
          />
        </div>
        {canOpenAdmin ? (
          <DropdownMenuItem asChild className="h-[38px] px-2">
            <Link href="/admin">
              <Shield className="size-[17px]" aria-hidden="true" />
              {shellCopy[locale].admin}
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <form action={signOutAction}>
          <DropdownMenuItem asChild className="h-[38px] px-2">
            <button type="submit" className="w-full">
              <LogOut className="size-[17px]" aria-hidden="true" />
              {shellCopy[locale].signOut}
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AppShell({
  children,
  displayName,
  email,
  locale,
  canOpenAdmin,
  initialCollapsed = false,
  project,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(initialCollapsed)
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false)

  function toggleSidebar() {
    const nextCollapsed = !collapsed
    document.cookie = `waypoint-sidebar-collapsed=${String(nextCollapsed)}; path=/; max-age=31536000; samesite=lax`
    setCollapsed(nextCollapsed)
  }

  return (
    <TooltipProvider delayDuration={280}>
      <div
        className={cn(
          "min-h-dvh bg-background md:grid motion-safe:transition-[grid-template-columns] motion-safe:duration-200 motion-reduce:transition-none",
          collapsed ? "md:grid-cols-[72px_minmax(0,1fr)]" : "md:grid-cols-[256px_minmax(0,1fr)]",
        )}
      >
        <aside
          data-testid="desktop-sidebar"
          data-collapsed={collapsed ? "true" : "false"}
          className="hidden h-dvh flex-col border-r border-border/70 bg-sidebar text-sidebar-foreground md:flex"
        >
          <header
            className={cn(
              "shrink-0",
              collapsed
                ? "flex flex-col items-center gap-2 py-2"
                : "flex h-14 items-center justify-between px-2",
            )}
          >
            {collapsed ? (
              <SidebarToggle collapsed={collapsed} locale={locale} onToggle={toggleSidebar} />
            ) : null}
            <Link
              href="/dashboard"
              className={cn(
                "flex items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring",
                collapsed ? "size-10 justify-center" : "gap-2",
              )}
              aria-label={shellCopy[locale].homeLink}
              data-testid="sidebar-logo"
            >
              <WaypointLogo size="sidebar" markOnly priority />
              {!collapsed ? (
                <span className="text-[15px] font-semibold tracking-tight">Waypoint</span>
              ) : null}
            </Link>
            {!collapsed ? (
              <SidebarToggle collapsed={collapsed} locale={locale} onToggle={toggleSidebar} />
            ) : null}
          </header>
          <div className={cn("shrink-0", collapsed ? "px-0" : "px-2")}>
            <SidebarItem
              icon={Plus}
              label={shellCopy[locale].newDirection}
              href="/projects/new"
              collapsed={collapsed}
              variant="primary"
              testId="sidebar-primary-action"
            />
          </div>
          <div className={cn("shrink-0 pt-4", collapsed ? "px-0" : "px-2")}>
            <Navigation collapsed={collapsed} locale={locale} project={project} />
          </div>
          <div className="flex-1" aria-hidden="true" />
          <nav
            className={cn("shrink-0", collapsed ? "px-0" : "px-2")}
            aria-label={shellCopy[locale].additionalNavigation}
          >
            <SidebarItem
              icon={Settings}
              label={shellCopy[locale].settings}
              href="/settings/profile"
              active={usePathname() === "/settings/profile"}
              collapsed={collapsed}
            />
          </nav>
          <footer className={cn("shrink-0 pb-3 pt-1", collapsed ? "px-0" : "px-2")}>
            <CollapsedTooltip label={shellCopy[locale].userMenu} enabled={collapsed}>
              <UserMenu
                displayName={displayName}
                email={email}
                canOpenAdmin={canOpenAdmin}
                collapsed={collapsed}
                locale={locale}
              />
            </CollapsedTooltip>
          </footer>
        </aside>
        <div className="min-w-0">
          <a
            href="#main-content"
            className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            {shellCopy[locale].skipToContent}
          </a>
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border/70 bg-background px-4 sm:px-6 md:hidden">
            <Sheet open={mobileNavigationOpen} onOpenChange={setMobileNavigationOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={shellCopy[locale].openNavigation}>
                  <Menu className="size-[18px]" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="flex w-[min(20rem,calc(100vw-2rem))] flex-col bg-sidebar p-0"
              >
                <SheetHeader className="h-14 flex-row items-center gap-3 border-b border-border/70 px-4 py-0">
                  <WaypointLogo size="sidebar" markOnly />
                  <SheetTitle className="text-left text-[15px] font-semibold">Waypoint</SheetTitle>
                </SheetHeader>
                <div className="space-y-4 px-3 pt-3">
                  <SidebarItem
                    icon={Plus}
                    label={shellCopy[locale].newDirection}
                    href="/projects/new"
                    variant="primary"
                    onClick={() => setMobileNavigationOpen(false)}
                  />
                  <Navigation
                    locale={locale}
                    project={project}
                    onNavigate={() => setMobileNavigationOpen(false)}
                  />
                </div>
                <div className="mt-auto border-t border-border/70 p-3">
                  <SidebarItem
                    icon={Settings}
                    label={shellCopy[locale].settings}
                    href="/settings/profile"
                    onClick={() => setMobileNavigationOpen(false)}
                  />
                  <UserMenu
                    displayName={displayName}
                    email={email}
                    canOpenAdmin={canOpenAdmin}
                    locale={locale}
                  />
                </div>
              </SheetContent>
            </Sheet>
            <Link
              href="/dashboard"
              className="flex items-center gap-2"
              aria-label={shellCopy[locale].homeLink}
            >
              <WaypointLogo size="sidebar" markOnly priority />
              <span className="text-[15px] font-semibold tracking-tight">Waypoint</span>
            </Link>
          </header>
          <main
            id="main-content"
            className="mx-auto w-full max-w-[68rem] px-5 py-8 sm:px-8 sm:py-10 lg:px-10"
          >
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}
