// app/(app)/board/page.tsx
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listMyTasks } from "@/lib/tasks/data";
import { ACTOR_LABELS, STAGE_OWNER, isMyTurn, movesFor } from "@/lib/tasks/workflow";
import { todayInIndia } from "@/lib/tasks/dates";
import { BoardColumns } from "./board-columns";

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
          ? movesFor(task, user).map(({ id, label, tone, to }) => ({ id, label, tone, to }))
          : [],
      };
    })
    .filter((card) => !onlyMine || card.myTurn);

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

      <BoardColumns cards={cards} />
    </div>
  );
}
