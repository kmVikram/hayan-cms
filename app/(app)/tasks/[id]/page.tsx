// app/(app)/tasks/[id]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getNames, getTask, listPeopleForJobs } from "@/lib/tasks/data";
import {
  CONTENT_TYPE_LABELS,
  EDITING_STATUS_LABELS,
  PRIORITY_LABELS,
} from "@/lib/tasks/constants";
import { ACTOR_LABELS, STAGE_OWNER, movesFor } from "@/lib/tasks/workflow";
import { TaskForm } from "../task-form";
import { EditingStatusSelect } from "./editing-status-select";
import { StageProgress } from "./stage-progress";
import { StageActions } from "./stage-actions";
import { FILE_SLOTS, FILE_SLOT_LABELS, FILE_SLOT_OWNER, canSetFile } from "@/lib/tasks/files";
import { FileSlots } from "./file-slots";
import { listActivity, sinceStage } from "@/lib/tasks/activity";
import { daysSince } from "@/lib/tasks/dates";
import { ActivityList } from "./activity-list";
import { ArrowLeft } from "lucide-react";
import { Badge, StageBadge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

export const instant = false;

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const task = await getTask(id);
  if (!task) notFound();

  const isAdmin = user.role === "admin";
  const canEditStatus = isAdmin || task.editorId === user.uid;

  // These three don't depend on each other, so fetch them at the same time.
  const [people, names, activity] = await Promise.all([
    isAdmin ? listPeopleForJobs() : null,
    getNames([task.scriptWriterId, task.editorId, task.publisherId]),
    listActivity(task.id),
  ]);
  const nameOf = (uid: string | null) => (uid ? names[uid] ?? "Unknown" : "Not assigned");

  // Whose turn is it? Show a name where we have one.
  const owner = STAGE_OWNER[task.stage];
  const ownerUid =
    owner === "scriptWriter" ? task.scriptWriterId
    : owner === "editor" ? task.editorId
    : owner === "publisher" ? task.publisherId
    : null;
  const waitingOn = !owner
    ? null
    : owner === "admin"
      ? "Admin"
      : `${ACTOR_LABELS[owner]} (${nameOf(ownerUid)})`;

  // Only what the buttons need: no rules go to the browser.
  const moves = movesFor(task, user).map(({ id, label, tone }) => ({ id, label, tone }));

  // One row per file slot: its link, who adds it, and whether you can change it.
  const fileSlots = FILE_SLOTS.map((slot) => ({
    slot,
    label: FILE_SLOT_LABELS[slot],
    ownerLabel: ACTOR_LABELS[FILE_SLOT_OWNER[slot]],
    link: task.files[slot] ?? null,
    canEdit: canSetFile(slot, task, user),
  }));

  // History for the timeline, and how long the task has been in its stage.
  const since = sinceStage(activity);
  const days = since === null || task.stage === "released" ? null : daysSince(since);
  const stageAge =
    days === null ? null : days === 0 ? "In this stage since today" : `In this stage for ${days} day${days === 1 ? "" : "s"}`;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="space-y-3">
        <Link href="/tasks" className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-3" })}>
          <ArrowLeft aria-hidden strokeWidth={2.5} />
          All tasks
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <StageBadge stage={task.stage} />
          <Badge>{CONTENT_TYPE_LABELS[task.contentType]}</Badge>
          <Badge tone={task.priority === "high" ? "red" : "plain"}>
            {PRIORITY_LABELS[task.priority]} priority
          </Badge>
        </div>
        <h1 className="text-3xl leading-tight sm:text-4xl">{task.title}</h1>
        <p className="text-base text-muted-foreground">Due {task.dueDate}</p>
      </div>

      {/* One column on phones; main + side panel on laptops, monitors and TVs. */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="space-y-6">
          <section aria-labelledby="stage-heading" className="space-y-4 rounded-md brutal-border brutal-shadow bg-card p-4 sm:p-5">
            <h2 id="stage-heading" className="text-xl">Stage</h2>
            <StageProgress stage={task.stage} />
            {stageAge && <p className="text-sm font-medium">{stageAge}</p>}
            {isAdmin && owner && owner !== "admin" && (
              <p className="text-sm text-muted-foreground">
                It&apos;s the {waitingOn}&apos;s turn. You can step in if needed.
              </p>
            )}
            <StageActions taskId={task.id} moves={moves} waitingOn={waitingOn} />
          </section>

          <FileSlots taskId={task.id} slots={fileSlots} />
          <ActivityList items={activity} />
        </div>

        <div className="space-y-6">
          <section aria-labelledby="status-heading" className="space-y-3 rounded-md brutal-border brutal-shadow bg-card p-4">
            <h2 id="status-heading" className="text-xl">Editing</h2>
            {canEditStatus ? (
              <EditingStatusSelect taskId={task.id} status={task.editingStatus} />
            ) : (
              <p className="text-sm">
                Status: <span className="font-bold">{EDITING_STATUS_LABELS[task.editingStatus]}</span>
              </p>
            )}
          </section>

          {people ? (
            <TaskForm people={people} task={task} />
          ) : (
            <section aria-labelledby="details-heading" className="space-y-3 rounded-md brutal-border brutal-shadow bg-card p-4">
              <h2 id="details-heading" className="text-xl">Details</h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Script writer</dt>
                <dd className="font-medium">{nameOf(task.scriptWriterId)}</dd>
                <dt className="text-muted-foreground">Editor</dt>
                <dd className="font-medium">{nameOf(task.editorId)}</dd>
                <dt className="text-muted-foreground">Publisher</dt>
                <dd className="font-medium">{nameOf(task.publisherId)}</dd>
                <dt className="text-muted-foreground">Assigned</dt>
                <dd className="font-medium">{task.assignedDate}</dd>
                <dt className="text-muted-foreground">Due</dt>
                <dd className="font-medium">{task.dueDate}</dd>
                <dt className="text-muted-foreground">Shoot</dt>
                <dd className="font-medium">{task.shootDate ?? "Not set"}</dd>
              </dl>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
