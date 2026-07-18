import type { ReactNode } from "react"
import { AuthCosmicLayout } from "@/features/auth/components/auth-cosmic-layout"
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <AuthCosmicLayout>{children}</AuthCosmicLayout>
}
