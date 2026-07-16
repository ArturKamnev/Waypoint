"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { useState, useSyncExternalStore } from "react"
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
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@learn2future/ui/components/ui/sidebar"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@learn2future/ui/components/ui/tooltip"
import { cn } from "@learn2future/ui/lib/utils"

import { signOutAction } from "@/features/auth/actions"

import { ThemeSwitcher } from "./theme-switcher"
import { WaypointLogo } from "./waypoint-logo"

interface AppShellProps {
  children: ReactNode
  displayName: string
  email: string
  canOpenAdmin?: boolean | undefined
  initialCollapsed?: boolean
  project?: { id: string; nextActionUrl: string; hasAcceptedRoute: boolean } | null
}

const baseNavigation = [
  { href: "/dashboard", label: "Главная", icon: House },
  { href: "/projects", label: "Моё обучение", icon: GraduationCap },
]

const sidebarStateEvent = "waypoint-sidebar-state"

function subscribeToSidebarState(onStoreChange: () => void) {
  window.addEventListener(sidebarStateEvent, onStoreChange)
  return () => window.removeEventListener(sidebarStateEvent, onStoreChange)
}

function getSidebarState() {
  return window.localStorage.getItem("waypoint-sidebar-collapsed") === "true"
}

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

function SidebarToggle({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const label = collapsed ? "Развернуть меню" : "Свернуть меню"
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          className="mx-auto size-10 shrink-0 rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground [&_svg]:size-[18px]"
          aria-label={label}
        >
          {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
        </Button>
      </TooltipTrigger>
      <TooltipContent side={collapsed ? "right" : "bottom"}>{label}</TooltipContent>
    </Tooltip>
  )
}

function Navigation({
  collapsed = false,
  mobile = false,
  onNavigate,
  project,
}: {
  collapsed?: boolean
  mobile?: boolean
  onNavigate?: () => void
  project?: AppShellProps["project"]
}) {
  const pathname = usePathname()
  const navigation = [
    ...baseNavigation.map((item) =>
      item.href === "/projects" && project ? { ...item, href: `/projects/${project.id}` } : item,
    ),
    ...(project
      ? [{ href: `/projects/${project.id}/roadmap`, label: "Учебный маршрут", icon: Route }]
      : []),
    ...(project?.hasAcceptedRoute
      ? [
          { href: project.nextActionUrl, label: "Текущая тема", icon: BookOpen },
          {
            href: `/projects/${project.id}/roadmap`,
            label: "Прогресс",
            icon: ChartNoAxesColumnIncreasing,
          },
        ]
      : []),
  ]

  return (
    <nav className={cn("space-y-1", collapsed && "mx-auto w-10")} aria-label="Основная навигация">
      {navigation.map(({ href, label, icon: Icon }) => {
        const active =
          pathname === href || (href === "/projects" && pathname.startsWith("/projects/"))
        const link = (
          <Link
            href={href}
            {...(onNavigate ? { onClick: onNavigate } : {})}
            className={cn(
              "flex min-h-10 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium transition-colors duration-150",
              active
                ? "bg-sidebar-accent text-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
              mobile && "min-h-11 px-3 text-base",
              collapsed && "size-10 justify-center px-0",
            )}
            aria-current={active ? "page" : undefined}
            aria-label={collapsed ? label : undefined}
          >
            <Icon className="size-[18px] shrink-0" aria-hidden="true" />
            <span
              className={cn(
                "min-w-0 max-w-44 truncate transition-[max-width,opacity] duration-150",
                collapsed && "max-w-0 opacity-0",
              )}
              aria-hidden={collapsed}
            >
              {label}
            </span>
          </Link>
        )

        return (
          <CollapsedTooltip key={href} label={label} enabled={collapsed}>
            {link}
          </CollapsedTooltip>
        )
      })}
    </nav>
  )
}

function initials(name: string) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")

  return letters.toLocaleUpperCase("ru-RU") || "П"
}

function UserMenu({
  displayName,
  email,
  canOpenAdmin = false,
  collapsed = false,
}: Omit<AppShellProps, "children"> & { collapsed?: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className={cn(
            "h-10 w-full min-w-0 justify-start gap-2.5 rounded-md px-2 text-left",
            collapsed && "mx-auto size-10 justify-center px-0",
          )}
          aria-label="Открыть меню пользователя"
        >
          <span
            className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-medium text-muted-foreground"
            aria-hidden="true"
          >
            {initials(displayName)}
          </span>
          <span
            className={cn(
              "min-w-0 flex-1 max-w-40 truncate text-sm transition-[max-width,opacity] duration-150",
              collapsed && "max-w-0 opacity-0",
            )}
            aria-hidden={collapsed}
          >
            {displayName}
          </span>
          {!collapsed ? (
            <Ellipsis className="size-4 text-muted-foreground" aria-hidden="true" />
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
        <DropdownMenuItem asChild>
          <Link href="/settings/profile">
            <UserRound className="size-[17px]" aria-hidden="true" />
            Профиль
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings/profile">
            <Settings className="size-[17px]" aria-hidden="true" />
            Настройки
          </Link>
        </DropdownMenuItem>
        <div className="px-1 py-1">
          <ThemeSwitcher className="h-9 w-full justify-start px-2" showLabel />
        </div>
        {canOpenAdmin ? (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <Shield className="size-[17px]" aria-hidden="true" />
              Административная панель
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <form action={signOutAction}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full">
              <LogOut className="size-[17px]" aria-hidden="true" />
              Выйти
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function SettingsLink({ collapsed }: { collapsed: boolean }) {
  const link = (
    <Link
      href="/settings/profile"
      className={cn(
        "flex min-h-10 items-center gap-2.5 rounded-md px-2.5 text-sm text-muted-foreground transition-colors duration-150 hover:bg-sidebar-accent/60 hover:text-foreground",
        collapsed && "mx-auto size-10 justify-center px-0",
      )}
      aria-label={collapsed ? "Настройки" : undefined}
    >
      <Settings className="size-[18px] shrink-0" aria-hidden="true" />
      <span
        className={cn(
          "min-w-0 max-w-40 truncate transition-[max-width,opacity] duration-150",
          collapsed && "max-w-0 opacity-0",
        )}
        aria-hidden={collapsed}
      >
        Настройки
      </span>
    </Link>
  )

  return (
    <CollapsedTooltip label="Настройки" enabled={collapsed}>
      {link}
    </CollapsedTooltip>
  )
}

export function AppShell({
  children,
  displayName,
  email,
  canOpenAdmin,
  initialCollapsed = false,
  project,
}: AppShellProps) {
  const collapsed = useSyncExternalStore(
    subscribeToSidebarState,
    getSidebarState,
    () => initialCollapsed,
  )
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false)

  function toggleSidebar() {
    window.localStorage.setItem("waypoint-sidebar-collapsed", String(!collapsed))
    document.cookie = `waypoint-sidebar-collapsed=${String(!collapsed)}; path=/; max-age=31536000; samesite=lax`
    window.dispatchEvent(new Event(sidebarStateEvent))
  }

  const createDirection = (
    <Button
      asChild
      className={cn(
        "h-10 w-full justify-start px-3 text-sm",
        collapsed && "mx-auto size-10 justify-center rounded-md px-0 [&_span]:sr-only",
      )}
    >
      <Link href="/projects/new">
        <Plus className="size-[18px]" aria-hidden="true" /> <span>Новое направление</span>
      </Link>
    </Button>
  )

  return (
    <TooltipProvider delayDuration={280}>
      <div
        className={cn(
          "min-h-dvh bg-background md:grid motion-safe:transition-[grid-template-columns] motion-safe:duration-200 motion-reduce:transition-none",
          collapsed ? "md:grid-cols-[4.5rem_1fr]" : "md:grid-cols-[16rem_1fr]",
        )}
      >
        <Sidebar
          data-testid="desktop-sidebar"
          data-collapsed={collapsed ? "true" : "false"}
          className={cn(
            "group/sidebar relative sticky top-0 hidden border-sidebar bg-sidebar text-sidebar-foreground motion-safe:transition-[width] motion-safe:duration-200 motion-reduce:transition-none md:flex",
            collapsed ? "w-[4.5rem]" : "w-[16rem]",
          )}
        >
          <SidebarHeader
            className={cn(
              "shrink-0",
              collapsed
                ? "flex h-[6.5rem] flex-col items-center gap-2 px-0 py-3"
                : "flex h-14 items-center justify-between px-3 py-0",
            )}
          >
            {collapsed ? <SidebarToggle collapsed={collapsed} onToggle={toggleSidebar} /> : null}
            <Link
              href="/dashboard"
              className={cn(
                "flex min-w-0 items-center gap-3 rounded-md focus-visible:ring-2 focus-visible:ring-ring",
                collapsed && "mx-auto size-10 justify-center",
              )}
              aria-label="Waypoint: перейти на главную"
            >
              <WaypointLogo size="sidebar" markOnly priority />
              <span
                className={cn(
                  "max-w-28 overflow-hidden text-[15px] font-semibold tracking-tight transition-[max-width,opacity] duration-150",
                  collapsed && "max-w-0 opacity-0",
                )}
                aria-hidden={collapsed}
              >
                Waypoint
              </span>
            </Link>
            {!collapsed ? <SidebarToggle collapsed={collapsed} onToggle={toggleSidebar} /> : null}
          </SidebarHeader>
          <SidebarContent
            className={cn(
              "space-y-4 pt-2",
              collapsed ? "px-0 [&>*]:mx-auto [&_nav]:w-10" : "px-2.5",
            )}
          >
            <div className={cn(collapsed && "mx-auto w-10")}>
              <CollapsedTooltip label="Новое направление" enabled={collapsed}>
                {createDirection}
              </CollapsedTooltip>
            </div>
            <Navigation collapsed={collapsed} project={project} />
          </SidebarContent>
          <SidebarFooter
            className={cn(
              "space-y-1 border-t-0 pb-3 pt-2",
              collapsed ? "px-0 [&>*]:mx-auto [&>*]:w-10" : "px-2.5",
            )}
          >
            <SettingsLink collapsed={collapsed} />
            <div className={cn(collapsed ? "mx-auto w-10" : "w-full")}>
              <UserMenu
                displayName={displayName}
                email={email}
                canOpenAdmin={canOpenAdmin}
                collapsed={collapsed}
              />
            </div>
          </SidebarFooter>
        </Sidebar>
        <div className="min-w-0">
          <a
            href="#main-content"
            className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            Перейти к содержанию
          </a>
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border/70 bg-background px-4 sm:px-6 md:hidden">
            <Sheet open={mobileNavigationOpen} onOpenChange={setMobileNavigationOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Открыть навигацию">
                  <Menu className="size-[18px]" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[min(20rem,calc(100vw-2rem))] bg-sidebar p-0">
                <SheetHeader className="h-14 flex-row items-center gap-3 border-b border-border/70 px-4 py-0">
                  <WaypointLogo size="sidebar" markOnly />
                  <SheetTitle className="text-left text-[15px] font-semibold">Waypoint</SheetTitle>
                </SheetHeader>
                <div className="space-y-4 px-3 pt-3">
                  <Button asChild className="h-10 w-full justify-start px-3">
                    <Link href="/projects/new" onClick={() => setMobileNavigationOpen(false)}>
                      <Plus className="size-[18px]" aria-hidden="true" /> Новое направление
                    </Link>
                  </Button>
                  <Navigation
                    mobile
                    project={project}
                    onNavigate={() => setMobileNavigationOpen(false)}
                  />
                </div>
                <div className="mt-auto border-t border-border/70 p-3">
                  <SettingsLink collapsed={false} />
                  <UserMenu displayName={displayName} email={email} canOpenAdmin={canOpenAdmin} />
                </div>
              </SheetContent>
            </Sheet>
            <Link
              href="/dashboard"
              className="flex items-center gap-2"
              aria-label="Waypoint: перейти на главную"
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
