// lib/tasks/activity.ts
import "server-only";
import type { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { getTask } from "./data";
import { EDITING_STATUSES, EDITING_STATUS_LABELS, isOneOf } from "./constants";
import { FILE_SLOTS, FILE_SLOT_LABELS } from "./files";

export type ActivityItem = {
  id: string;
  type: string; // "created", "stage", "file", ...
  who: string; // the person's name
  text: string; // what they did, as a sentence
  when: string; // e.g. "12 Dec 2026, 6:40 pm"
  atMs: number | null; // the time as a number, for working out "days since"
};

/** How each stage move reads in the timeline. Keys match the move ids in workflow.ts. */
const MOVE_TEXT: Record<string, string> = {
  submit_script: "submitted the script",
  resubmit_script: "resubmitted the script",
  approve_script: "approved the script",
  redo_script: "sent the script back for a redo",
  shoot_done: "marked the shoot done",
  submit_edit: "submitted the edit for review",
  approve_edit: "approved the edit",
  redo_edit: "sent the edit back to the editor",
  mark_scheduled: "marked it scheduled",
  approve_release: "approved the release",
};

/** Turn one stored record into a sentence (without the person's name). */
function describe(data: Record<string, unknown>): string {
  switch (data.type) {
    case "created":
      return "created the task";
    case "edited":
      return "edited the task details";
    case "editing_status":
      return isOneOf(EDITING_STATUSES, data.status)
        ? `set editing status to ${EDITING_STATUS_LABELS[data.status]}`
        : "changed the editing status";
    case "stage":
      return MOVE_TEXT[String(data.action)] ?? "moved the task";
    case "file": {
      const label = isOneOf(FILE_SLOTS, data.slot) ? FILE_SLOT_LABELS[data.slot] : "a file";
      return data.action === "remove" ? `removed the ${label} link` : `added the ${label} link`;
    }
    default:
      return "updated the task";
  }
}

// "12 Dec 2026, 6:40 pm", always in India's time zone.
const timeFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  dateStyle: "medium",
  timeStyle: "short",
});

/** A task's history, newest first. Empty if you can't see the task. */
export async function listActivity(taskId: string): Promise<ActivityItem[]> {
  const task = await getTask(taskId); // access check: same rule as the task page
  if (!task) return [];

  const snap = await adminDb
    .collection("tasks")
    .doc(taskId)
    .collection("activity")
    .orderBy("at", "desc")
    .limit(100)
    .get();

  return snap.docs.map((doc) => {
    const data = doc.data();
    const at = data.at as Timestamp | undefined;
    return {
      id: doc.id,
      type: String(data.type),
      who: data.byName ?? "Someone",
      text: describe(data),
      when: at ? timeFormat.format(at.toDate()) : "just now",
      atMs: at ? at.toMillis() : null,
    };
  });
}

/** When the task entered its current stage: its latest move, or when it was created. */
export function sinceStage(items: ActivityItem[]): number | null {
  const latest = items.find((item) => item.type === "stage" || item.type === "created");
  return latest?.atMs ?? null;
}
