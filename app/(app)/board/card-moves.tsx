// app/(app)/board/card-moves.tsx
"use client";

import { useState, useTransition } from "react";
import { moveTask } from "../tasks/actions";
import { Button } from "@/components/ui/button";

type Move = { id: string; label: string; tone: "primary" | "secondary" };

export function CardMoves({ taskId, moves }: { taskId: string; moves: Move[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (moves.length === 0) return null; // not your turn: no buttons

  function run(moveId: string) {
    setError(null);
    startTransition(async () => {
      const result = await moveTask(taskId, moveId);
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <div className="space-y-1 pt-1">
      <div className="flex flex-wrap gap-1.5">
        {moves.map((move) => (
          <Button
            key={move.id}
            size="sm"
            variant={move.tone === "primary" ? "default" : "outline"}
            disabled={pending}
            onClick={() => run(move.id)}
          >
            {move.label}
          </Button>
        ))}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
