// app/(app)/board/task-card.tsx
import Link from "next/link";
import { CONTENT_TYPE_LABELS, PRIORITY_LABELS, type Task } from "@/lib/tasks/constants";
import { CardMoves } from "./card-moves";

type Move = { id: string; label: string; tone: "primary" | "secondary" };

type Props = {
  task: Task;
  myTurn: boolean;
  overdue: boolean;
  waitingOn: string | null;
  moves: Move[];
};

export function TaskCard({ task, myTurn, overdue, waitingOn, moves }: Props) {
  return (
    <div
      className={`space-y-2 rounded-lg border bg-background p-3 text-sm ${
        myTurn ? "border-foreground" : ""
      }`}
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

      {!myTurn && waitingOn && (
        <p className="text-xs text-muted-foreground">Waiting on: {waitingOn}</p>
      )}

      <CardMoves taskId={task.id} moves={moves} />
    </div>
  );
}
