import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

/** Shared look for text inputs, selects and textareas. */
export const fieldClass =
  "w-full min-w-0 rounded-md brutal-border bg-card px-3 text-base text-foreground outline-none brutal-focus placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:border-destructive aria-invalid:bg-destructive-soft md:text-sm"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        fieldClass,
        "h-10 py-1 pointer-coarse:h-11 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-bold",
        className
      )}
      {...props}
    />
  )
}

export { Input }
