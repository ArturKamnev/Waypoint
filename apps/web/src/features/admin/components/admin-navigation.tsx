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
import { useDocumentMessages } from "@/features/presentation/components/use-document-locale"

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { admin: copy } = useDocumentMessages()
  const items = [
    [copy.overview, "/admin", House],
    [copy.users, "/admin/users", Users],
    [copy.projects, "/admin/projects", GraduationCap],
    [copy.aiSettings, "/admin/ai", Settings],
    [copy.aiRequests, "/admin/ai/requests", Search],
    [copy.content, "/admin/content", BookOpen],
    [copy.audit, "/admin/audit", ScrollText],
    [copy.system, "/admin/system", ServerCog],
  ] as const
  return (
    <nav className="space-y-1" aria-label={copy.navigation}>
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
  const { admin: copy } = useDocumentMessages()
  const [open, setOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const commandItems = [
    [copy.overview, "/admin"],
    [copy.users, "/admin/users"],
    [copy.projects, "/admin/projects"],
    [copy.aiSettings, "/admin/ai"],
    [copy.aiRequests, "/admin/ai/requests"],
    [copy.content, "/admin/content"],
    [copy.audit, "/admin/audit"],
    [copy.system, "/admin/system"],
  ] as const
  return (
    <>
      <Sidebar className="sticky top-0 hidden w-[17rem] border-sidebar bg-sidebar text-sidebar-foreground md:flex">
        <SidebarHeader className="flex items-center gap-2">
          <WaypointLogo size="compact" priority />
          <div>
            <Link href="/admin" className="text-sm font-semibold tracking-tight">
              Waypoint
            </Link>
            <p className="text-xs text-muted-foreground">{copy.administration}</p>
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
            {copy.backToLearning}
          </Link>
        </SidebarFooter>
      </Sidebar>
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border/70 bg-background px-4 md:hidden">
        <Link
          href="/admin"
          className="flex items-center gap-2"
          aria-label={`Waypoint: ${copy.administration.toLowerCase()}`}
        >
          <WaypointLogo size="compact" />
          <span className="text-sm font-semibold">{copy.administration}</span>
        </Link>
        <div className="flex items-center gap-1">
          <ThemeSwitcher />
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={copy.openNavigation}>
                <Menu aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[min(20rem,calc(100vw-2rem))] bg-sidebar p-3">
              <SheetHeader className="sr-only">
                <SheetTitle>{copy.navigation}</SheetTitle>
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
        {copy.search}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="top" className="mx-auto mt-8 max-w-xl rounded-lg p-0">
          <Command>
            <CommandInput placeholder={copy.searchPlaceholder} />
            <CommandList>
              <CommandEmpty>{copy.nothingFound}</CommandEmpty>
              <CommandGroup heading={copy.sections}>
                {commandItems.map(([label, href]) => (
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
