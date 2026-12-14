import * as React from "react"
import { AlertTriangle, CheckCircle2 } from "lucide-react"
import { cn } from "cn"

type NoticeProps = {
  tone: "error" | "success"
  size?: "sm" | "default"
  className?: string
  children: React.ReactNode
}

/**
 * An inline error or success message: black text on a tinted box with an icon,
 * so it reads clearly without relying on color. Errors are announced to screen
 * readers right away; successes politely.
 */
function Notice({ tone, size = "default", className, children }: NoticeProps) {
  const Icon = tone === "error" ? AlertTriangle : CheckCircle2
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-md border-2 border-border font-medium text-black",
        tone === "error" ? "bg-destructive-soft" : "bg-(--stage-editing-pending)",
        size === "sm" ? "px-2 py-1 text-xs" : "px-3 py-2 text-sm",
        className
      )}
    >
      <Icon className={cn("shrink-0", size === "sm" ? "mt-px size-3.5" : "mt-0.5 size-4")} strokeWidth={2.5} aria-hidden />
      <span>{children}</span>
    </p>
  )
}

export { Notice }
