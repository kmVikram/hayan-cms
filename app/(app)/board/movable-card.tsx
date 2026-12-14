// app/(app)/board/movable-card.tsx
"use client";

import { useOptimistic, useState, useTransition } from "react";
import { moveTask } from "../tasks/actions";
import { TaskCard } from "./task-card";
import type { Card } from "./board-columns";

/**
 * A single card that runs its own moves, for lists where cards don't change
 * columns (My work). The buttons disappear at once while the move saves.
 */
export function MovableCard(card: Card) {
  const [, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [shown, showSaving] = useOptimistic(card, (current: Card) => ({
    ...current,
    myTurn: false,
    moves: [],
    saving: true,
  }));

  function runMove(moveId: string) {
    setError(null);
    startTransition(async () => {
      showSaving(null);
      const result = await moveTask(card.task.id, moveId);
      if (result && !result.ok) {
        const message = result.error;
        startTransition(() => setError(message));
      }
    });
  }

  return <TaskCard {...shown} error={error} onMove={(move) => runMove(move.id)} />;
}
