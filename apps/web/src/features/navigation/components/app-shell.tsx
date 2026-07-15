"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { useState } from "react"
import {
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Shield,
  UserCircle,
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
}
const navigation = [
  { href: "/dashboard", label: "Главная", icon: LayoutDashboard },
  { href: "/projects", label: "Моё обучение", icon: FolderKanban },
]

function Navigation({
  collapsed = false,
  mobile = false,
}: {
  collapsed?: boolean
  mobile?: boolean
}) {
  const pathname = usePathname()
  return (
    <nav className="space-y-1" aria-label="Основная навигация">
      {navigation.map(({ href, label, icon: Icon }) => {
        const active =
          pathname === href || (href === "/projects" && pathname.startsWith("/projects/"))
        const link = (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-accent text-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              mobile && "py-2 text-base",
              collapsed && "justify-center px-2",
            )}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            <span className={collapsed ? "sr-only" : undefined}>{label}</span>
          </Link>
        )
        return collapsed ? (
          <TooltipProvider key={href} delayDuration={250}>
            <Tooltip>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right">{label}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          link
        )
      })}
    </nav>
  )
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
          className={cn("w-full justify-start gap-2 px-2", collapsed && "justify-center px-0")}
          aria-label="Открыть меню пользователя"
        >
          <UserCircle className="size-5" aria-hidden="true" />
          <span className={cn("truncate", collapsed && "sr-only")}>{displayName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <span className="block truncate">{displayName}</span>
          <span className="block truncate font-normal text-muted-foreground">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings/profile">
            <UserCircle aria-hidden="true" />
            Профиль
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings/profile">
            <Settings aria-hidden="true" />
            Настройки
          </Link>
        </DropdownMenuItem>
        <div className="px-1 py-1">
          <ThemeSwitcher className="w-full justify-start px-2" showLabel />
        </div>
        {canOpenAdmin ? (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <Shield aria-hidden="true" />
              Административная панель
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <form action={signOutAction}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full">
              <LogOut aria-hidden="true" />
              Выйти
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AppShell({ children, displayName, email, canOpenAdmin }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false)
  return (
    <div
      className={cn(
        "min-h-dvh bg-background md:grid",
        collapsed ? "md:grid-cols-[4.75rem_1fr]" : "md:grid-cols-[17rem_1fr]",
      )}
    >
      <Sidebar
        className={cn(
          "sticky top-0 hidden border-sidebar bg-sidebar text-sidebar-foreground transition-[width] duration-150 md:flex",
          collapsed ? "w-[4.75rem]" : "w-[17rem]",
        )}
      >
        <SidebarHeader
          className={cn("flex items-center", collapsed ? "justify-center px-3" : "justify-between")}
        >
          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Waypoint: перейти на главную"
          >
            <WaypointLogo size="compact" priority />
            {!collapsed ? (
              <span className="text-sm font-semibold tracking-tight">Waypoint</span>
            ) : null}
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Развернуть боковую панель" : "Свернуть боковую панель"}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        </SidebarHeader>
        <SidebarContent className="space-y-5 pt-2">
          <Button
            asChild
            className={cn("w-full justify-start", collapsed && "size-10 px-0 [&_span]:sr-only")}
          >
            <Link href="/projects/new">
              <Plus aria-hidden="true" /> <span>Новое направление</span>
            </Link>
          </Button>
          <Navigation collapsed={collapsed} />
        </SidebarContent>
        <SidebarFooter className="space-y-1">
          <Link
            href="/settings/profile"
            className={cn(
              "flex min-h-10 items-center gap-3 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
              collapsed && "justify-center px-0",
            )}
          >
            <Settings className="size-5" aria-hidden="true" />
            <span className={collapsed ? "sr-only" : undefined}>Настройки</span>
          </Link>
          <div
            className={cn(
              "flex items-center gap-1",
              collapsed ? "justify-center" : "justify-between",
            )}
          >
            <UserMenu
              displayName={displayName}
              email={email}
              canOpenAdmin={canOpenAdmin}
              collapsed={collapsed}
            />
            {!collapsed ? <ThemeSwitcher /> : null}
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
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border/70 bg-background px-4 sm:px-6 md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Открыть навигацию"
              >
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[min(20rem,calc(100vw-2rem))] bg-sidebar p-0">
              <SheetHeader className="flex-row items-center gap-2 border-b border-border/70 p-4">
                <WaypointLogo size="compact" />
                <SheetTitle className="text-left">Waypoint</SheetTitle>
              </SheetHeader>
              <div className="space-y-5 p-3">
                <Button asChild className="w-full justify-start">
                  <Link href="/projects/new">
                    <Plus aria-hidden="true" /> Новое направление
                  </Link>
                </Button>
                <Navigation mobile />
              </div>
              <div className="border-t border-border/70 p-3">
                <ThemeSwitcher className="w-full justify-start" />
              </div>
            </SheetContent>
          </Sheet>
          <Link
            href="/dashboard"
            className="flex items-center gap-2 md:hidden"
            aria-label="Waypoint: перейти на главную"
          >
            <WaypointLogo size="compact" priority />
            <span className="text-sm font-semibold">Waypoint</span>
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <ThemeSwitcher className="sm:inline-flex" />
            <UserMenu displayName={displayName} email={email} canOpenAdmin={canOpenAdmin} />
          </div>
        </header>
        <main
          id="main-content"
          className="mx-auto w-full max-w-[68rem] px-5 py-8 sm:px-8 sm:py-10 lg:px-10"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
