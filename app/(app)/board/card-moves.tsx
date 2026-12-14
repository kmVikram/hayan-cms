// app/(app)/board/card-moves.tsx
"use client";

import { Button } from "@/components/ui/button";
import type { Move } from "./task-card";

type Props = { moves: Move[]; onMove: (move: Move) => void };

/** The move buttons on a board card. The board runs the move and shows it at once. */
export function CardMoves({ moves, onMove }: Props) {
  if (moves.length === 0) return null; // not your turn, or a move is saving: no buttons

  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {moves.map((move) => (
        <Button
          key={move.id}
          size="sm"
          // Long labels wrap instead of overflowing a narrow column.
          className="h-auto min-h-9 flex-1 py-1.5 leading-tight whitespace-normal"
          variant={move.tone === "primary" ? "default" : "outline"}
          onClick={() => onMove(move)}
        >
          {move.label}
        </Button>
      ))}
    </div>
  );
}
