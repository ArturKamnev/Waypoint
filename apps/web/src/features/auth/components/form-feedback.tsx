import { CircleAlert, CircleCheck } from "lucide-react"

import { Alert, AlertDescription } from "@learn2future/ui/components/ui/alert"

export function FormFeedback({
  status,
  message,
}: {
  status: "error" | "success"
  message: string
}) {
  const Icon = status === "error" ? CircleAlert : CircleCheck

  return (
    <Alert
      variant={status === "error" ? "destructive" : "default"}
      className={status === "success" ? "border-primary/30 bg-primary/5" : undefined}
      aria-live="polite"
    >
      <Icon aria-hidden="true" />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}
