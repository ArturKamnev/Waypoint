import { Skeleton } from "@learn2future/ui/components/ui/skeleton"

export default function ProjectsLoading() {
  return (
    <div className="space-y-8">
      <div className="flex justify-between">
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-36" />
        </div>
        <Skeleton className="h-9 w-40" />
      </div>
      <Skeleton className="h-9 w-full" />
      <div className="space-y-5 border-t border-border/70 pt-5">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    </div>
  )
}
