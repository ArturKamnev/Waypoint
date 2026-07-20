"use client"

import { forwardRef, useState, type ComponentProps } from "react"
import { Eye, EyeOff } from "lucide-react"

import { Button } from "@learn2future/ui/components/ui/button"
import { Input } from "@learn2future/ui/components/ui/input"

export const PasswordInput = forwardRef<
  HTMLInputElement,
  Omit<ComponentProps<typeof Input>, "type"> & { showLabel: string; hideLabel: string }
>(function PasswordInput({ showLabel, hideLabel, ...props }, ref) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input ref={ref} type={visible ? "text" : "password"} className="pr-11" {...props} />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="absolute right-0 top-0 h-11 w-11"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? hideLabel : showLabel}
      >
        {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
      </Button>
    </div>
  )
})
