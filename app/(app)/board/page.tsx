// app/(app)/board/page.tsx
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listMyTasks } from "@/lib/tasks/data";
import { STAGES, STAGE_LABELS } from "@/lib/tasks/constants";
import { ACTOR_LABELS, STAGE_OWNER, isMyTurn, movesFor } from "@/lib/tasks/workflow";
import { todayInIndia } from "@/lib/tasks/dates";
import { TaskCard } from "./task-card";

export const instant = false;

type Props = { searchParams: Promise<{ mine?: string }> };

export default async function BoardPage({ searchParams }: Props) {
  const user = await requireUser();
  const { mine } = await searchParams;
  const onlyMine = mine === "1";

  const tasks = await listMyTasks();
  const today = todayInIndia(); // safe: requireUser() made this a request-time page

  // Everything each card needs, worked out once here.
  const cards = tasks
    .map((task) => {
      const myTurn = isMyTurn(task, user);
      const owner = STAGE_OWNER[task.stage];
      return {
        task,
        myTurn,
        overdue: task.stage !== "released" && task.dueDate < today,
        waitingOn: owner ? ACTOR_LABELS[owner] : null,
        // Buttons only on your turns; only what the buttons need.
        moves: myTurn
          ? movesFor(task, user).map(({ id, label, tone }) => ({ id, label, tone }))
          : [],
      };
    })
    .filter((card) => !onlyMine || card.myTurn);

  // One column per stage, in order. "Script redo" only when it has cards.
  const columns = STAGES.map((stage) => ({
    stage,
    cards: cards.filter((card) => card.task.stage === stage),
  })).filter((column) => column.stage !== "script_redo" || column.cards.length > 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Board</h1>
        <Link
          href={onlyMine ? "/board" : "/board?mine=1"}
          className={`rounded-full border px-3 py-1 text-sm ${
            onlyMine ? "border-foreground font-medium" : "text-muted-foreground"
          }`}
        >
          {onlyMine ? "✓ Only my turn" : "Only my turn"}
        </Link>
      </div>

      {/* Columns side by side; scroll sideways on small screens. */}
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
              column.cards.map((card) => <TaskCard key={card.task.id} {...card} />)
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
