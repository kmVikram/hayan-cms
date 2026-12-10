// lib/tasks/workflow.ts
import type { AppUser } from "@/lib/auth/roles";
import type { EditingStatus, Stage, Task } from "./constants";
import type { FileSlot } from "./files";

/** Who acts at a stage: the admin, or one of the three people on the task. */
export type Actor = "admin" | "scriptWriter" | "editor" | "publisher";

export type Transition = {
  id: string; // unique name for this move
  from: Stage;
  to: Stage;
  label: string; // the button text
  who: Actor;
  tone: "primary" | "secondary"; // secondary = the quieter "send back" buttons
  editingStatus?: EditingStatus; // also set the editing status, if given
  requiresFile?: FileSlot; // this file must be added before the move
};

/** Every allowed move. Nothing else can change a task's stage. */
export const TRANSITIONS: Transition[] = [
  { id: "submit_script", from: "script", to: "script_review", label: "Submit script", who: "scriptWriter", tone: "primary", requiresFile: "script" },
  { id: "resubmit_script", from: "script_redo", to: "script_review", label: "Submit script", who: "scriptWriter", tone: "primary", requiresFile: "script" },
  { id: "approve_script", from: "script_review", to: "shoot_pending", label: "Approve script", who: "admin", tone: "primary" },
  { id: "redo_script", from: "script_review", to: "script_redo", label: "Send back for redo", who: "admin", tone: "secondary" },
  { id: "shoot_done", from: "shoot_pending", to: "editing_pending", label: "Mark shoot done", who: "admin", tone: "primary" },
  { id: "submit_edit", from: "editing_pending", to: "review_pending", label: "Submit edit for review", who: "editor", tone: "primary", editingStatus: "waiting_for_review", requiresFile: "final" },
  { id: "approve_edit", from: "review_pending", to: "review_done", label: "Approve edit", who: "admin", tone: "primary", editingStatus: "finished" },
  { id: "redo_edit", from: "review_pending", to: "editing_pending", label: "Send back to editor", who: "admin", tone: "secondary", editingStatus: "in_progress" },
  { id: "mark_scheduled", from: "review_done", to: "scheduled", label: "Mark as scheduled", who: "publisher", tone: "primary" },
  { id: "approve_release", from: "scheduled", to: "released", label: "Approve & mark released", who: "admin", tone: "primary" },
];

/** Whose turn it is at each stage. null = finished. */
export const STAGE_OWNER: Record<Stage, Actor | null> = {
  script: "scriptWriter",
  script_review: "admin",
  script_redo: "scriptWriter",
  shoot_pending: "admin",
  editing_pending: "editor",
  review_pending: "admin",
  review_done: "publisher",
  scheduled: "admin",
  released: null,
};

export const ACTOR_LABELS: Record<Actor, string> = {
  admin: "Admin",
  scriptWriter: "Script writer",
  editor: "Editor",
  publisher: "Publisher",
};

type People = Pick<Task, "scriptWriterId" | "editorId" | "publisherId">;

/** True when this user is the actor (or is the admin, who can always act). */
export function isActor(actor: Actor, task: People, user: AppUser): boolean {
  if (user.role === "admin") return true; // admin can step in for anyone
  if (actor === "scriptWriter") return task.scriptWriterId === user.uid;
  if (actor === "editor") return task.editorId === user.uid;
  if (actor === "publisher") return task.publisherId === user.uid;
  return false; // "admin" moves need the admin role
}

/** May this user make this move on this task? */
export function canRun(transition: Transition, task: People, user: AppUser): boolean {
  return isActor(transition.who, task, user);
}

/** The moves this user can make right now, for the buttons. */
export function movesFor(task: Task, user: AppUser): Transition[] {
  return TRANSITIONS.filter((t) => t.from === task.stage && canRun(t, task, user));
}

/** True when the task is waiting on this user. */
export function isMyTurn(task: Task, user: AppUser): boolean {
  const owner = STAGE_OWNER[task.stage];
  if (!owner) return false;
  if (owner === "admin") return user.role === "admin";
  if (user.role === "admin") return false; // don't flag others' turns as the admin's
  return isActor(owner, task, user);
}
