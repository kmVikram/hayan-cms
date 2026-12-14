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
          className="flex-1"
          variant={move.tone === "primary" ? "default" : "outline"}
          onClick={() => onMove(move)}
        >
          {move.label}
        </Button>
      ))}
    </div>
  );
}
