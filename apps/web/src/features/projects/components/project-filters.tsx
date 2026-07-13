"use client"

import { Search, X } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import { Button } from "@learn2future/ui/components/ui/button"
import { Input } from "@learn2future/ui/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@learn2future/ui/components/ui/select"

import { PROJECT_STATUS_LABELS } from "../project.types"

export function ProjectFilters({
  initialQuery,
  initialStatus,
}: {
  initialQuery: string
  initialStatus: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [query, setQuery] = useState(initialQuery)
  const [status, setStatus] = useState(initialStatus)

  function update(nextQuery: string, nextStatus: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (nextQuery.trim()) params.set("q", nextQuery.trim())
    else params.delete("q")
    if (nextStatus !== "all") params.set("status", nextStatus)
    else params.delete("status")
    router.replace(`${pathname}${params.size ? `?${params.toString()}` : ""}`)
  }

  return (
    <form
      className="flex flex-col gap-3 sm:flex-row"
      onSubmit={(event) => {
        event.preventDefault()
        update(query, status)
      }}
    >
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
        <Input
          aria-label="Поиск по названию"
          className="pl-9"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Поиск по названию"
        />
      </div>
      <Select
        value={status}
        onValueChange={(value) => {
          setStatus(value)
          update(query, value)
        }}
      >
        <SelectTrigger aria-label="Фильтр по статусу" className="w-full sm:w-52">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Все статусы</SelectItem>
          {Object.entries(PROJECT_STATUS_LABELS).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="submit" variant="outline">
        Найти
      </Button>
      {(query || status !== "all") && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Сбросить фильтры"
          onClick={() => {
            setQuery("")
            setStatus("all")
            update("", "all")
          }}
        >
          <X />
        </Button>
      )}
    </form>
  )
}
