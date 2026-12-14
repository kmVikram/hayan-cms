// app/(app)/tasks/[id]/stage-progress.tsx
import { Check } from "lucide-react";
import { STAGES, STAGE_LABELS, type Stage } from "@/lib/tasks/constants";
import { stageBg } from "@/components/ui/badge";

/** The pipeline as chunky steps: done ones ticked, the current one in its color. */
export function StageProgress({ stage }: { stage: Stage }) {
  // Hide "Script redo" unless the task is in it right now.
  const steps = STAGES.filter((step) => step !== "script_redo" || stage === "script_redo");
  const current = steps.indexOf(stage);

  return (
    <ol aria-label="Pipeline" className="grid gap-2 text-sm sm:flex sm:flex-wrap">
      {steps.map((step, index) => {
        const done = index < current;
        const isCurrent = index === current;
        return (
          <li
            key={step}
            aria-current={isCurrent ? "step" : undefined}
            className={`flex items-center gap-1.5 rounded-md border-2 px-3 py-1.5 ${
              isCurrent
                ? `border-border font-bold brutal-shadow-sm ${stageBg(step)}`
                : done
                  ? "border-border bg-muted"
                  : "border-dashed border-border/50 text-muted-foreground"
            }`}
          >
            {done && <Check className="size-4" strokeWidth={3} aria-label="Done:" />}
            {isCurrent && <span className="sr-only">Current:</span>}
            {STAGE_LABELS[step]}
          </li>
        );
      })}
    </ol>
  );
}
