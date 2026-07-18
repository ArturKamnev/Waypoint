import { redirect } from "next/navigation"

export default async function LegacySignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  const params = new URLSearchParams({ mode: "login" })
  if (next) params.set("next", next)
  redirect(`/auth?${params.toString()}`)
}
