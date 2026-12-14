import * as React from "react"
import { cn } from "cn"
import { STAGE_LABELS, type Stage } from "@/lib/tasks/constants"

// Literal class names so Tailwind finds them. Black text passes AA on every fill.
const STAGE_BG: Record<Stage, string> = {
  script: "bg-(--stage-script)",
  script_review: "bg-(--stage-script-review)",
  script_redo: "bg-(--stage-script-redo)",
  shoot_pending: "bg-(--stage-shoot-pending)",
  editing_pending: "bg-(--stage-editing-pending)",
  review_pending: "bg-(--stage-review-pending)",
  review_done: "bg-(--stage-review-done)",
  scheduled: "bg-(--stage-scheduled)",
  released: "bg-(--stage-released)",
}

/** The background class for a stage's color. Always show the stage name with it. */
export function stageBg(stage: Stage): string {
  return STAGE_BG[stage]
}

const TONES = {
  plain: "bg-card",
  yellow: "bg-primary",
  red: "bg-destructive",
  muted: "bg-muted",
} as const

type BadgeProps = React.ComponentProps<"span"> & { tone?: keyof typeof TONES }

/** A small bordered label: stage, "Your turn", "Overdue", priority. */
function Badge({ tone = "plain", className, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md border-2 border-border px-2 py-0.5 text-xs font-bold whitespace-nowrap text-black",
        TONES[tone],
        className
      )}
      {...props}
    />
  )
}

/** A badge in the stage's color with its name. */
function StageBadge({ stage, className }: { stage: Stage; className?: string }) {
  return <Badge className={cn(stageBg(stage), className)}>{STAGE_LABELS[stage]}</Badge>
}

export { Badge, StageBadge }
