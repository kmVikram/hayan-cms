// app/(app)/board/board-columns.tsx
"use client";

import { startTransition, useOptimistic, useState } from "react";
import { STAGES, STAGE_LABELS, type Stage, type Task } from "@/lib/tasks/constants";
import { moveTask } from "../tasks/actions";
import { TaskCard, type Move } from "./task-card";
import { Badge, stageBg } from "@/components/ui/badge";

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
    // Scrolls sideways on every screen; on phones each column snaps into place.
    <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-1 pb-6 sm:mx-0 sm:snap-none sm:px-1">
      {columns.map((column) => (
        <section
          key={column.stage}
          aria-labelledby={`col-${column.stage}`}
          className="w-[85vw] max-w-80 shrink-0 snap-start self-start overflow-hidden rounded-md brutal-border bg-muted sm:w-72 2xl:w-80"
        >
          <h2
            id={`col-${column.stage}`}
            className={`flex items-center justify-between gap-2 border-b-2 border-border px-3 py-2 text-base ${stageBg(column.stage)}`}
          >
            {STAGE_LABELS[column.stage]}
            <Badge aria-label={`${column.cards.length} tasks`}>{column.cards.length}</Badge>
          </h2>
          <div className="space-y-3 p-3">
          {column.cards.length === 0 ? (
            <p className="py-2 text-center text-sm text-muted-foreground">Nothing here</p>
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
          </div>
        </section>
      ))}
    </div>
  );
}
