import * as React from "react"
import { cn } from "cn"
import { fieldClass } from "./input"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldClass, "min-h-24 py-2", className)}
      {...props}
    />
  )
}

export { Textarea }
