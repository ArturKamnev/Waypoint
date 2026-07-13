"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { FolderKanban, LayoutDashboard, LogOut, Menu, Settings, UserCircle } from "lucide-react"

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
import { cn } from "@learn2future/ui/lib/utils"

import { signOutAction } from "@/features/auth/actions"

interface AppShellProps {
  children: ReactNode
  displayName: string
  email: string
}

const navigation = [
  { href: "/dashboard", label: "Главная", icon: LayoutDashboard },
  { href: "/projects", label: "Проекты", icon: FolderKanban },
  { href: "/settings/profile", label: "Настройки", icon: Settings },
]

function Navigation({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname()
  return (
    <nav className="space-y-1" aria-label="Основная навигация">
      {navigation.map(({ href, label, icon: Icon }) => {
        const active =
          pathname === href || (href === "/projects" && pathname.startsWith("/projects/"))
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-1 focus-visible:ring-ring",
              active
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              mobile && "py-3 text-base",
            )}
          >
            <Icon className="size-4" />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

function UserMenu({ displayName, email }: Omit<AppShellProps, "children">) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="max-w-48 justify-start gap-2 px-2">
          <UserCircle />
          <span className="truncate">{displayName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>
          <span className="block truncate">{displayName}</span>
          <span className="block truncate font-normal text-muted-foreground">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings/profile">
            <Settings />
            Настройки
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <form action={signOutAction}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full">
              <LogOut />
              Выйти
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function AppShell({ children, displayName, email }: AppShellProps) {
  return (
    <div className="min-h-dvh bg-background md:grid md:grid-cols-[16rem_1fr]">
      <Sidebar className="hidden md:flex">
        <SidebarHeader>
          <Link
            href="/dashboard"
            className="flex items-center gap-3 rounded-md px-2 py-1 font-semibold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-sm text-primary-foreground">
              L2F
            </span>
            <span>Learn2Future</span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <Navigation />
        </SidebarContent>
        <SidebarFooter>
          <p className="px-2 text-xs text-muted-foreground">Обучение строится по шагам.</p>
        </SidebarFooter>
      </Sidebar>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur sm:px-6">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Открыть навигацию"
              >
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left">
              <SheetHeader>
                <SheetTitle className="text-left">Learn2Future</SheetTitle>
              </SheetHeader>
              <Navigation mobile />
            </SheetContent>
          </Sheet>
          <Link href="/dashboard" className="font-semibold md:hidden">
            Learn2Future
          </Link>
          <div className="ml-auto">
            <UserMenu displayName={displayName} email={email} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
      </div>
    </div>
  )
}
