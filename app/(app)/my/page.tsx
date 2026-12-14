// app/(app)/my/page.tsx
import { requireUser } from "@/lib/auth/session";
import { listMyTasks } from "@/lib/tasks/data";
import { ACTOR_LABELS, STAGE_OWNER, isMyTurn, movesFor } from "@/lib/tasks/workflow";
import { addDays, todayInIndia } from "@/lib/tasks/dates";
import { MovableCard } from "../board/movable-card";
import type { Card } from "../board/board-columns";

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
    <div className="mx-auto max-w-5xl space-y-10">
      <div>
        <h1 className="text-2xl font-semibold">My work</h1>
        <p className="text-sm text-muted-foreground">
          {yourTurn.length === 0
            ? "Nothing is waiting on you right now."
            : `${yourTurn.length} task${yourTurn.length === 1 ? " is" : "s are"} waiting on you.`}
        </p>
      </div>

      <Section title="Your turn" empty="All clear." cards={yourTurn} />
      <Section title="Due within a week" empty="Nothing due this week." cards={dueSoon} />
      <Section title="Waiting on others" empty="Nothing else in progress." cards={waiting} />
    </div>
  );
}

/** One titled group of cards, or a short message when it's empty. */
function Section({ title, empty, cards }: { title: string; empty: string; cards: Card[] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">
        {title} <span className="font-normal text-muted-foreground">({cards.length})</span>
      </h2>
      {cards.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <MovableCard key={card.task.id} {...card} />
          ))}
        </div>
      )}
    </section>
  );
}
