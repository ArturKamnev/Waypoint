"use client"

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@learn2future/ui/components/ui/command"
import { Sheet, SheetContent, SheetTrigger } from "@learn2future/ui/components/ui/sheet"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@learn2future/ui/components/ui/sidebar"
import { Button } from "@learn2future/ui/components/ui/button"
import { LayoutDashboard, Menu, Search, Settings2, ShieldCheck, Users } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

const items = [
  ["Обзор", "/admin", LayoutDashboard],
  ["Пользователи", "/admin/users", Users],
  ["Учебные проекты", "/admin/projects", ShieldCheck],
  ["AI и модели", "/admin/ai", Settings2],
  ["AI-запросы", "/admin/ai/requests", Search],
  ["Контент", "/admin/content", ShieldCheck],
  ["Журнал действий", "/admin/audit", ShieldCheck],
  ["Система", "/admin/system", Settings2],
] as const

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="space-y-1" aria-label="Административная навигация">
      {items.map(([label, href, Icon]) => (
        <Link
          {...(onNavigate ? { onClick: onNavigate } : {})}
          key={href}
          href={href}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <Icon aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  )
}

export function AdminNavigation({ email }: { email: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  return (
    <>
      <Sidebar className="sticky top-0 hidden md:flex">
        <SidebarHeader>
          <Link href="/admin" className="font-semibold tracking-tight">
            Learn2Future <span className="text-primary">Администрирование</span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <NavLinks />
        </SidebarContent>
        <SidebarFooter>
          <p className="truncate text-xs text-muted-foreground">{email}</p>
          <Link
            href="/dashboard"
            className="mt-2 block text-xs text-primary underline-offset-4 hover:underline"
          >
            Вернуться в приложение
          </Link>
        </SidebarFooter>
      </Sidebar>
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-background/95 px-4 backdrop-blur md:hidden">
        <Link href="/admin" className="text-sm font-semibold">
          Администрирование
        </Link>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Открыть навигацию">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <div className="p-4 font-semibold">Learn2Future</div>
            <div className="px-3">
              <NavLinks onNavigate={() => setMobileOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>
      </header>
      <Button
        onClick={() => setOpen(true)}
        variant="outline"
        className="fixed bottom-4 right-4 z-30 hidden gap-2 md:flex"
      >
        <Search />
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
