// app/(app)/board/task-card.tsx
import Link from "next/link";
import { CONTENT_TYPE_LABELS, PRIORITY_LABELS, type Stage, type Task } from "@/lib/tasks/constants";
import { CardMoves } from "./card-moves";

export type Move = { id: string; label: string; tone: "primary" | "secondary"; to: Stage };

type Props = {
  task: Task;
  myTurn: boolean;
  overdue: boolean;
  waitingOn: string | null;
  moves: Move[];
  saving?: boolean;
  error: string | null;
  onMove: (move: Move) => void;
};

export function TaskCard({ task, myTurn, overdue, waitingOn, moves, saving, error, onMove }: Props) {
  return (
    <div
      className={`space-y-2 rounded-lg border bg-background p-3 text-sm ${
        myTurn ? "border-foreground" : ""
      } ${saving ? "opacity-60" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <Link href={`/tasks/${task.id}`} className="font-medium leading-snug hover:underline">
          {task.title}
        </Link>
        {myTurn && (
          <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
            Your turn
          </span>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        {CONTENT_TYPE_LABELS[task.contentType]} ·{" "}
        <span className={task.priority === "high" ? "text-destructive" : undefined}>
          {PRIORITY_LABELS[task.priority]}
        </span>
      </p>

      <p className={`text-xs ${overdue ? "font-medium text-destructive" : "text-muted-foreground"}`}>
        {overdue ? "Overdue · " : "Due "}
        {task.dueDate}
      </p>

      {saving && <p className="text-xs text-muted-foreground">Saving…</p>}
      {!saving && !myTurn && waitingOn && (
        <p className="text-xs text-muted-foreground">Waiting on: {waitingOn}</p>
      )}

      <CardMoves moves={moves} onMove={onMove} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
