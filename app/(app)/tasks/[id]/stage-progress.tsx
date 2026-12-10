// app/(app)/tasks/[id]/stage-progress.tsx
import { STAGES, STAGE_LABELS, type Stage } from "@/lib/tasks/constants";

export function StageProgress({ stage }: { stage: Stage }) {
  // Hide "Script redo" unless the task is in it right now.
  const steps = STAGES.filter((step) => step !== "script_redo" || stage === "script_redo");
  const current = steps.indexOf(stage);

  return (
    <ol className="flex flex-wrap gap-2 text-xs">
      {steps.map((step, index) => {
        const style =
          index < current
            ? "border-transparent bg-muted text-muted-foreground" // done
            : index === current
              ? "border-foreground font-semibold" // current
              : "text-muted-foreground"; // still to come
        return (
          <li key={step} className={`rounded-full border px-3 py-1 ${style}`}>
            {index < current && "✓ "}
            {STAGE_LABELS[step]}
          </li>
        );
      })}
    </ol>
  );
}
