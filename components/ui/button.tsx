import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// Neo-brutalist buttons: black outline, hard shadow, press-in on click.
// Heights grow to 44px on touch screens so they're easy to tap.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-md font-bold whitespace-nowrap outline-none select-none brutal-focus disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "brutal-border brutal-shadow-sm brutal-press bg-primary text-primary-foreground",
        outline: "brutal-border brutal-shadow-sm brutal-press bg-card text-foreground",
        secondary: "brutal-border brutal-shadow-sm brutal-press bg-secondary text-secondary-foreground",
        ghost: "border-2 border-transparent hover:border-border hover:bg-card",
        destructive: "brutal-border brutal-shadow-sm brutal-press bg-destructive text-black",
        link: "text-foreground underline underline-offset-4 decoration-2 hover:decoration-4",
      },
      size: {
        default: "h-10 gap-2 px-4 text-sm pointer-coarse:h-11",
        xs: "h-8 gap-1 px-2 text-xs pointer-coarse:h-11 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-9 gap-1.5 px-3 text-sm pointer-coarse:h-11 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 px-5 text-base",
        icon: "size-10 pointer-coarse:size-11",
        "icon-xs": "size-8 pointer-coarse:size-11 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-9 pointer-coarse:size-11",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
