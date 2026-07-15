import * as React from "react"

import { cn } from "@learn2future/ui/lib/utils"

const Sidebar = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, ...props }, ref) => (
    <aside
      ref={ref}
      className={cn("flex h-dvh w-64 flex-col border-r border-border/70 bg-sidebar", className)}
      {...props}
    />
  ),
)
Sidebar.displayName = "Sidebar"
const SidebarHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("p-4", className)} {...props} />,
)
SidebarHeader.displayName = "SidebarHeader"
const SidebarContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex-1 overflow-y-auto px-3", className)} {...props} />
  ),
)
SidebarContent.displayName = "SidebarContent"
const SidebarFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("border-t border-border/70 p-3", className)} {...props} />
  ),
)
SidebarFooter.displayName = "SidebarFooter"

export { Sidebar, SidebarContent, SidebarFooter, SidebarHeader }
