// app/(app)/tasks/[id]/stage-actions.tsx
"use client";

import { useState, useTransition } from "react";
import { moveTask } from "../actions";
import { Button } from "@/components/ui/button";

type Move = { id: string; label: string; tone: "primary" | "secondary" };
type Props = { taskId: string; moves: Move[]; waitingOn: string | null };

export function StageActions({ taskId, moves, waitingOn }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(moveId: string) {
    setError(null);
    startTransition(async () => {
      const result = await moveTask(taskId, moveId);
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <div className="space-y-2">
      {moves.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {moves.map((move) => (
            <Button
              key={move.id}
              variant={move.tone === "primary" ? "default" : "outline"}
              disabled={pending}
              onClick={() => run(move.id)}
            >
              {pending ? "Working…" : move.label}
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {waitingOn ? `Waiting on: ${waitingOn}` : "Released. Nothing left to do."}
        </p>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
