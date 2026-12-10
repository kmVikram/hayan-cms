// app/(app)/tasks/page.tsx
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listMyTasks } from "@/lib/tasks/data";
import { CONTENT_TYPE_LABELS, PRIORITY_LABELS, STAGE_LABELS } from "@/lib/tasks/constants";
import { ACTOR_LABELS, STAGE_OWNER, isMyTurn } from "@/lib/tasks/workflow";
import { todayInIndia } from "@/lib/tasks/dates";

export const instant = false;

export default async function TasksPage() {
  const user = await requireUser();
  const tasks = await listMyTasks();
  const today = todayInIndia(); // safe here: requireUser() made this a request-time page
  const isAdmin = user.role === "admin";

  // Add "your turn" and "overdue" to each task, then put your turns first.
  const rows = tasks
    .map((task) => ({
      task,
      myTurn: isMyTurn(task, user),
      overdue: task.stage !== "released" && task.dueDate < today,
    }))
    .sort((a, b) => Number(b.myTurn) - Number(a.myTurn)); // keeps due-date order within each group

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{isAdmin ? "All tasks" : "My tasks"}</h1>
        {isAdmin && (
          <Link
            href="/tasks/new"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/80"
          >
            New task
          </Link>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {isAdmin ? "No tasks yet. Create the first one." : "Nothing assigned to you yet."}
        </p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {rows.map(({ task, myTurn, overdue }) => {
            const owner = STAGE_OWNER[task.stage];
            return (
              <li key={task.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Link href={`/tasks/${task.id}`} className="truncate font-medium hover:underline">
                      {task.title}
                    </Link>
                    {myTurn && (
                      <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                        Your turn
                      </span>
                    )}
                  </div>
                  <p className="text-muted-foreground">
                    {CONTENT_TYPE_LABELS[task.contentType]} · {STAGE_LABELS[task.stage]}
                    {!myTurn && owner && ` · Waiting on: ${ACTOR_LABELS[owner]}`}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={overdue ? "font-medium text-destructive" : undefined}>
                    {overdue ? "Overdue · " : "Due "}
                    {task.dueDate}
                  </p>
                  <p className={task.priority === "high" ? "text-destructive" : "text-muted-foreground"}>
                    {PRIORITY_LABELS[task.priority]}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
