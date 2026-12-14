// app/(app)/board/task-card.tsx
import Link from "next/link";
import { AlertTriangle, CalendarClock, Loader2 } from "lucide-react";
import { CONTENT_TYPE_LABELS, PRIORITY_LABELS, type Stage, type Task } from "@/lib/tasks/constants";
import { Badge } from "@/components/ui/badge";
import { CardMoves } from "./card-moves";
import { Notice } from "@/components/ui/notice";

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
    <article
      aria-busy={saving || undefined}
      // Compact in narrow board columns; roomier once the column is 14rem+ wide.
      className={`space-y-2 rounded-md brutal-border bg-card p-2.5 text-sm @[14rem]:space-y-3 @[14rem]:p-3 ${
        myTurn ? "brutal-shadow" : "brutal-shadow-sm"
      } ${saving ? "opacity-70" : ""}`}
    >
      {(myTurn || overdue || task.priority === "high") && (
        <div className="flex flex-wrap gap-1.5">
          {myTurn && <Badge tone="yellow">Your turn</Badge>}
          {overdue && (
            <Badge tone="red">
              <AlertTriangle className="size-3" strokeWidth={3} aria-hidden />
              Overdue
            </Badge>
          )}
          {task.priority === "high" && <Badge tone="plain">High priority</Badge>}
        </div>
      )}

      <h3 className="text-sm leading-snug break-words @[14rem]:text-base">
        <Link href={`/tasks/${task.id}`} className="underline-offset-4 hover:underline">
          {task.title}
        </Link>
      </h3>

      <dl className="space-y-1 text-xs">
        <div className="flex flex-wrap gap-x-1">
          <dt className="sr-only">Type</dt>
          <dd className="font-medium">{CONTENT_TYPE_LABELS[task.contentType]}</dd>
          {/* Narrow columns skip normal priorities; high priority always shows as a badge. */}
          {task.priority !== "high" && (
            <dd className="hidden text-muted-foreground @[14rem]:block">· {PRIORITY_LABELS[task.priority]} priority</dd>
          )}
        </div>
        <div className="flex items-center gap-1 whitespace-nowrap">
          <CalendarClock className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
          <dt className="sr-only">Due</dt>
          <dd className={overdue ? "font-bold" : undefined}>
            <span className="hidden @[14rem]:inline">Due </span>
            {task.dueDate}
          </dd>
        </div>
      </dl>

      {saving && (
        <p className="flex items-center gap-1.5 text-xs font-medium" role="status">
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
          Saving…
        </p>
      )}
      {!saving && !myTurn && waitingOn && (
        <p className="text-xs text-muted-foreground">Waiting on: {waitingOn}</p>
      )}

      <CardMoves moves={moves} onMove={onMove} />
      {error && (
        <Notice tone="error" size="sm">{error}</Notice>
      )}
    </article>
  );
}
