// app/(app)/board/board-columns.tsx
"use client";

import { startTransition, useOptimistic, useState } from "react";
import { STAGES, STAGE_LABELS, type Stage, type Task } from "@/lib/tasks/constants";
import { moveTask } from "../tasks/actions";
import { TaskCard, type Move } from "./task-card";

export type Card = {
  task: Task;
  myTurn: boolean;
  overdue: boolean;
  waitingOn: string | null;
  moves: Move[];
  saving?: boolean;
};

type Moving = { taskId: string; to: Stage };

/**
 * The board columns. A move shows on screen at once (the card jumps to its new
 * column) while the server saves it. When the save finishes the board shows the
 * server's copy again; if it failed, the card is back where it was with the error.
 */
export function BoardColumns({ cards }: { cards: Card[] }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [shown, showMove] = useOptimistic(cards, (current: Card[], { taskId, to }: Moving) =>
    current.map((card) =>
      card.task.id === taskId
        ? // Whose turn it is next comes from the server once the save is done.
          { ...card, task: { ...card.task, stage: to }, myTurn: false, waitingOn: null, moves: [], saving: true }
        : card,
    ),
  );

  function runMove(taskId: string, move: Move) {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[taskId];
      return next;
    });
    startTransition(async () => {
      showMove({ taskId, to: move.to });
      const result = await moveTask(taskId, move.id);
      if (result && !result.ok) {
        const message = result.error;
        startTransition(() => setErrors((prev) => ({ ...prev, [taskId]: message })));
      }
    });
  }

  // One column per stage, in order. "Script redo" only when it has cards.
  const columns = STAGES.map((stage) => ({
    stage,
    cards: shown.filter((card) => card.task.stage === stage),
  })).filter((column) => column.stage !== "script_redo" || column.cards.length > 0);

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {columns.map((column) => (
        <section key={column.stage} className="w-72 shrink-0 space-y-3 rounded-lg bg-muted/50 p-3">
          <h2 className="flex items-center justify-between text-sm font-semibold">
            {STAGE_LABELS[column.stage]}
            <span className="font-normal text-muted-foreground">{column.cards.length}</span>
          </h2>
          {column.cards.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nothing here</p>
          ) : (
            column.cards.map((card) => (
              <TaskCard
                key={card.task.id}
                {...card}
                error={errors[card.task.id] ?? null}
                onMove={(move) => runMove(card.task.id, move)}
              />
            ))
          )}
        </section>
      ))}
    </div>
  );
}
