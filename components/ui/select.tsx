import * as React from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "cn"
import { fieldClass } from "./input"

/** A native <select> in the brutalist field style. Native keeps phones and screen readers happy. */
function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className={cn("relative w-full", className)}>
      <select
        data-slot="select"
        className={cn(fieldClass, "h-10 appearance-none pr-9 font-medium pointer-coarse:h-11")}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
        strokeWidth={2.5}
        aria-hidden
      />
    </div>
  )
}

export { Select }
