import { PageLoading } from "@/components/system-states"

export default function Loading() {
  return (
    <main className="min-h-dvh px-5">
      <PageLoading label="Подготавливаем интерфейс" />
    </main>
  )
}
