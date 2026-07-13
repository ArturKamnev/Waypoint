import type { ReactNode } from "react"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@learn2future/ui/components/ui/card"

export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="gap-2">
        <CardTitle>
          <h1 className="text-balance text-2xl leading-tight">{title}</h1>
        </CardTitle>
        <CardDescription className="text-pretty leading-6">{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
      {footer ? <CardFooter className="justify-center border-t py-4">{footer}</CardFooter> : null}
    </Card>
  )
}
