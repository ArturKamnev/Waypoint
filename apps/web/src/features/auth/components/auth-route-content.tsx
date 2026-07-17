"use client"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
export function AuthRouteContent({ children }: { children: ReactNode }) { const pathname = usePathname(); return <div key={pathname} className="auth-route-content">{children}</div> }
