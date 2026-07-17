import { LoaderCircle } from "lucide-react"

import { Button } from "@learn2future/ui/components/ui/button"

export function SubmitButton({ pending, children, pendingText = "Подождите…" }: { pending: boolean; children: string; pendingText?: string }) {
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? (
        <LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
      ) : null}
      {pending ? pendingText : children}
    </Button>
  )
}
