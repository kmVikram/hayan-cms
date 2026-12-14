// app/(app)/my/page.tsx
import { requireUser } from "@/lib/auth/session";
import { listMyTasks } from "@/lib/tasks/data";
import { ACTOR_LABELS, STAGE_OWNER, isMyTurn, movesFor } from "@/lib/tasks/workflow";
import { addDays, todayInIndia } from "@/lib/tasks/dates";
import { MovableCard } from "../board/movable-card";
import type { Card } from "../board/board-columns";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";

export const instant = false;

export default async function MyWorkPage() {
  const user = await requireUser();
  const tasks = await listMyTasks(); // already soonest-due first
  const today = todayInIndia(); // safe: after requireUser()
  const weekAhead = addDays(today, 7);

  // Same card details as the board, for every task that isn't finished.
  const cards = tasks
    .filter((task) => task.stage !== "released")
    .map((task) => {
      const myTurn = isMyTurn(task, user);
      const owner = STAGE_OWNER[task.stage];
      return {
        task,
        myTurn,
        overdue: task.dueDate < today,
        waitingOn: owner ? ACTOR_LABELS[owner] : null,
        moves: myTurn
          ? movesFor(task, user).map(({ id, label, tone, to }) => ({ id, label, tone, to }))
          : [],
      };
    });

  const yourTurn = cards
    .filter((card) => card.myTurn)
    .sort((a, b) => Number(b.overdue) - Number(a.overdue)); // overdue first
  const dueSoon = cards.filter((card) => !card.myTurn && card.task.dueDate <= weekAhead);
  const waiting = cards.filter((card) => !card.myTurn && card.task.dueDate > weekAhead);

  return (
    <div className="mx-auto max-w-7xl space-y-10">
      <PageHeader
        title="My work"
        description={
          yourTurn.length === 0
            ? "Nothing is waiting on you right now."
            : `${yourTurn.length} task${yourTurn.length === 1 ? " is" : "s are"} waiting on you.`
        }
      />

      <Section title="Your turn" empty="All clear." cards={yourTurn} />
      <Section title="Due within a week" empty="Nothing due this week." cards={dueSoon} />
      <Section title="Waiting on others" empty="Nothing else in progress." cards={waiting} />
    </div>
  );
}

/** One titled group of cards, or a short message when it's empty. */
function Section({ title, empty, cards }: { title: string; empty: string; cards: Card[] }) {
  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-2 text-xl">
        {title} <Badge aria-label={`${cards.length} tasks`}>{cards.length}</Badge>
      </h2>
      {cards.length === 0 ? (
        <EmptyState>{empty}</EmptyState>
      ) : (
        <div className="@container grid gap-4 sm:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4">
          {cards.map((card) => (
            <MovableCard key={card.task.id} {...card} />
          ))}
        </div>
      )}
    </section>
  );
}
