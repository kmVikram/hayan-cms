// app/(app)/tasks/[id]/stage-actions.tsx
"use client";

import { useState, useTransition } from "react";
import { moveTask } from "../actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

type Move = { id: string; label: string; tone: "primary" | "secondary" };
type Props = { taskId: string; moves: Move[]; waitingOn: string | null };

export function StageActions({ taskId, moves, waitingOn }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [clicked, setClicked] = useState<string | null>(null); // which button shows "Working…"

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
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {moves.map((move) => (
            <Button
              key={move.id}
              size="lg"
              variant={move.tone === "primary" ? "default" : "outline"}
              disabled={pending}
              onClick={() => {
                setClicked(move.id);
                run(move.id);
              }}
            >
              {pending && clicked === move.id ? "Working…" : move.label}
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-sm font-medium">
          {waitingOn ? `Waiting on: ${waitingOn}` : "Released. Nothing left to do."}
        </p>
      )}
      {error && (
        <Notice tone="error">{error}</Notice>
      )}
    </div>
  );
}
