"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import {
  BookOpen,
  GraduationCap,
  House,
  Menu,
  ScrollText,
  Search,
  ServerCog,
  Settings,
  Users,
} from "lucide-react"
import { Button } from "@learn2future/ui/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@learn2future/ui/components/ui/command"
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
import { ThemeSwitcher } from "@/features/navigation/components/theme-switcher"
import { WaypointLogo } from "@/features/navigation/components/waypoint-logo"

const items = [
  ["Обзор", "/admin", House],
  ["Пользователи", "/admin/users", Users],
  ["Направления обучения", "/admin/projects", GraduationCap],
  ["Наставник и настройки", "/admin/ai", Settings],
  ["История обращений", "/admin/ai/requests", Search],
  ["Учебные материалы", "/admin/content", BookOpen],
  ["Журнал действий", "/admin/audit", ScrollText],
  ["Система", "/admin/system", ServerCog],
] as const

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  return (
    <nav className="space-y-1" aria-label="Административная навигация">
      {items.map(([label, href, Icon]) => {
        const active = pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`))
        return (
          <Link
            {...(onNavigate ? { onClick: onNavigate } : {})}
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${active ? "bg-sidebar-accent text-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"}`}
          >
            <Icon className="size-[18px]" aria-hidden="true" />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

export function AdminNavigation({ email }: { email: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  return (
    <>
      <Sidebar className="sticky top-0 hidden w-[17rem] border-sidebar bg-sidebar text-sidebar-foreground md:flex">
        <SidebarHeader className="flex items-center gap-2">
          <WaypointLogo size="compact" priority />
          <div>
            <Link href="/admin" className="text-sm font-semibold tracking-tight">
              Waypoint
            </Link>
            <p className="text-xs text-muted-foreground">Администрирование</p>
          </div>
        </SidebarHeader>
        <SidebarContent className="pt-2">
          <NavLinks />
        </SidebarContent>
        <SidebarFooter>
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs text-muted-foreground">{email}</p>
            <ThemeSwitcher />
          </div>
          <Link
            href="/dashboard"
            className="mt-3 block text-xs font-medium text-primary underline-offset-4 hover:underline"
          >
            Вернуться к обучению
          </Link>
        </SidebarFooter>
      </Sidebar>
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border/70 bg-background px-4 md:hidden">
        <Link
          href="/admin"
          className="flex items-center gap-2"
          aria-label="Waypoint: администрирование"
        >
          <WaypointLogo size="compact" />
          <span className="text-sm font-semibold">Администрирование</span>
        </Link>
        <div className="flex items-center gap-1">
          <ThemeSwitcher />
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Открыть навигацию">
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[min(20rem,calc(100vw-2rem))] bg-sidebar p-3">
              <SheetHeader className="sr-only">
                <SheetTitle>Административная навигация</SheetTitle>
              </SheetHeader>
              <NavLinks onNavigate={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <Button
        onClick={() => setOpen(true)}
        variant="outline"
        className="fixed bottom-5 right-5 z-30 hidden gap-2 md:flex"
      >
        <Search aria-hidden="true" />
        Поиск
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="top" className="mx-auto mt-8 max-w-xl rounded-lg p-0">
          <Command>
            <CommandInput placeholder="Перейти к разделу…" />
            <CommandList>
              <CommandEmpty>Ничего не найдено.</CommandEmpty>
              <CommandGroup heading="Разделы">
                {items.map(([label, href]) => (
                  <CommandItem
                    key={href}
                    value={label}
                    onSelect={() => {
                      setOpen(false)
                      router.push(href)
                    }}
                  >
                    {label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </SheetContent>
      </Sheet>
    </>
  )
}
