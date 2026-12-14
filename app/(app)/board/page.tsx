// app/(app)/board/page.tsx
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listMyTasks } from "@/lib/tasks/data";
import { ACTOR_LABELS, STAGE_OWNER, isMyTurn, movesFor } from "@/lib/tasks/workflow";
import { todayInIndia } from "@/lib/tasks/dates";
import { BoardColumns } from "./board-columns";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";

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
    // On big screens the board fills exactly one screen (minus the page padding).
    <div className="flex flex-col gap-6 xl:h-[calc(100dvh-3rem)] 2xl:h-[calc(100dvh-5rem)]">
      <PageHeader
        title="Board"
        description={`${cards.length} task${cards.length === 1 ? "" : "s"}${onlyMine ? " waiting on you" : ""}`}
        actions={
          <Link
            href={onlyMine ? "/board" : "/board?mine=1"}
            className={buttonVariants({ variant: onlyMine ? "default" : "outline" })}
          >
            {onlyMine ? "✓ Only my turn" : "Only my turn"}
          </Link>
        }
      />

      <BoardColumns cards={cards} />
    </div>
  );
}
