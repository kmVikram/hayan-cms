// app/(app)/tasks/page.tsx
import Link from "next/link";
import { AlertTriangle, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { listMyTasks } from "@/lib/tasks/data";
import { CONTENT_TYPE_LABELS, PRIORITY_LABELS } from "@/lib/tasks/constants";
import { ACTOR_LABELS, STAGE_OWNER, isMyTurn } from "@/lib/tasks/workflow";
import { todayInIndia } from "@/lib/tasks/dates";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Badge, StageBadge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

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

  const newTask = (
    <Link href="/tasks/new" className={buttonVariants({ size: "lg" })}>
      <Plus aria-hidden strokeWidth={3} />
      New task
    </Link>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title={isAdmin ? "All tasks" : "My tasks"}
        description={`${rows.length} task${rows.length === 1 ? "" : "s"}, your turns first`}
        actions={isAdmin ? newTask : undefined}
      />

      {rows.length === 0 ? (
        <EmptyState action={isAdmin ? newTask : undefined}>
          {isAdmin ? "No tasks yet. Create the first one." : "Nothing assigned to you yet."}
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {rows.map(({ task, myTurn, overdue }) => {
            const owner = STAGE_OWNER[task.stage];
            return (
              <li
                key={task.id}
                className={`relative flex flex-col gap-3 rounded-md brutal-border bg-card p-4 text-sm sm:flex-row sm:items-center sm:justify-between ${
                  myTurn ? "brutal-shadow" : "brutal-shadow-sm"
                }`}
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StageBadge stage={task.stage} />
                    {myTurn && <Badge tone="yellow">Your turn</Badge>}
                    {overdue && (
                      <Badge tone="red">
                        <AlertTriangle className="size-3" strokeWidth={3} aria-hidden />
                        Overdue
                      </Badge>
                    )}
                  </div>
                  {/* The whole row is clickable through this link's stretched area. */}
                  <Link
                    href={`/tasks/${task.id}`}
                    className="block text-base font-bold underline-offset-4 after:absolute after:inset-0 hover:underline"
                  >
                    {task.title}
                  </Link>
                  <p className="text-muted-foreground">
                    {CONTENT_TYPE_LABELS[task.contentType]}
                    {!myTurn && owner && ` · Waiting on: ${ACTOR_LABELS[owner]}`}
                  </p>
                </div>
                <div className="flex shrink-0 gap-4 sm:block sm:text-right">
                  <p className={overdue ? "font-bold" : "font-medium"}>Due {task.dueDate}</p>
                  <p className={task.priority === "high" ? "font-bold" : "text-muted-foreground"}>
                    {PRIORITY_LABELS[task.priority]} priority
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
