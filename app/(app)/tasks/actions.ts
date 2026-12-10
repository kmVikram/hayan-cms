// app/(app)/tasks/actions.ts
"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { requireRole, requireUser } from "@/lib/auth/session";
import type { Role } from "@/lib/auth/roles";
import {
  CONTENT_TYPES,
  PRIORITIES,
  EDITING_STATUSES,
  JOB_ROLES,
  isOneOf,
  type EditingStatus,
} from "@/lib/tasks/constants";
import { TRANSITIONS, canRun } from "@/lib/tasks/workflow";
import { STAGE_LABELS } from "@/lib/tasks/constants";
import { FILE_SLOTS, FILE_SLOT_LABELS, FILE_SLOT_OWNER, canSetFile, isDriveUrl } from "@/lib/tasks/files";
import { ACTOR_LABELS } from "@/lib/tasks/workflow";
import { todayInIndia } from "@/lib/tasks/dates";
import type { DocumentSnapshot, WriteBatch } from "firebase-admin/firestore";

export type FormResult = { ok: true; message: string } | { ok: false; error: string } | null;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Read and check the task form. Returns clean data, or the first problem found. */
async function readTaskForm(formData: FormData) {
  const text = (name: string) => String(formData.get(name) ?? "").trim();

  const title = text("title");
  const contentType = text("contentType");
  const priority = text("priority");
  const assignedDate = text("assignedDate");
  const dueDate = text("dueDate");
  const shootDate = text("shootDate") || null;
  const scriptWriterId = text("scriptWriterId") || null;
  const editorId = text("editorId") || null;
  const publisherId = text("publisherId") || null;

  if (title.length < 3) return { error: "Title must be at least 3 characters." };
  if (!isOneOf(CONTENT_TYPES, contentType)) return { error: "Choose a content type." };
  if (!isOneOf(PRIORITIES, priority)) return { error: "Choose a priority." };
  if (!DATE_PATTERN.test(assignedDate)) return { error: "Pick an assigned date." };
  if (!DATE_PATTERN.test(dueDate)) return { error: "Pick a due date." };
  if (dueDate < assignedDate) return { error: "Due date can't be before the assigned date." };
  if (shootDate && !DATE_PATTERN.test(shootDate)) return { error: "Shoot date isn't valid." };

  // Each picked person must exist, be active, and have a role that fits the job.
  const picks: [string | null, readonly Role[], string][] = [
    [scriptWriterId, JOB_ROLES.scriptWriter, "script writer"],
    [editorId, JOB_ROLES.editor, "editor"],
    [publisherId, JOB_ROLES.publisher, "publisher"],
  ];
  // Read everyone picked in one round trip instead of one read per person.
  const chosen = picks.filter(([uid]) => uid);
  const snaps = chosen.length
    ? await adminDb.getAll(...chosen.map(([uid]) => adminDb.collection("users").doc(uid!)))
    : [];
  for (const [i, [, roles, job]] of chosen.entries()) {
    const person = snaps[i];
    if (!person.exists || person.get("disabled") === true || !roles.includes(person.get("role"))) {
      return { error: `The chosen ${job} can't do that job. Pick someone else.` };
    }
  }

  const memberIds = [scriptWriterId, editorId, publisherId].filter(
    (id): id is string => Boolean(id),
  );

  return {
    data: {
      title,
      contentType,
      priority,
      assignedDate,
      dueDate,
      shootDate,
      scriptWriterId,
      editorId,
      publisherId,
      memberIds: [...new Set(memberIds)],
    },
  };
}

/** Admin creates a task. On success, opens the new task's page. */
export async function createTask(_previous: FormResult, formData: FormData): Promise<FormResult> {
  const admin = await requireRole("admin");
  const result = await readTaskForm(formData);
  if ("error" in result) return { ok: false, error: result.error! };

  const ref = adminDb.collection("tasks").doc();
  const batch = adminDb.batch(); // the task and its first history entry in one write
  batch.create(ref, {
    ...result.data,
    stage: "script", // every task starts here
    editingStatus: "begin",
    createdBy: admin.uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  logActivity(batch, ref.id, admin, { type: "created" });
  await batch.commit();
  redirect(`/tasks/${ref.id}`); // stops here and opens the task
}

/** Admin edits a task. taskId is attached by the form with .bind(). */
export async function updateTask(
  taskId: string,
  _previous: FormResult,
  formData: FormData,
): Promise<FormResult> {
  const admin = await requireRole("admin");
  const result = await readTaskForm(formData);
  if ("error" in result) return { ok: false, error: result.error! };

  try {
    const batch = adminDb.batch(); // update fails (and nothing is logged) if the task is gone
    batch.update(adminDb.collection("tasks").doc(taskId), {
      ...result.data,
      updatedAt: FieldValue.serverTimestamp(),
    });
    logActivity(batch, taskId, admin, { type: "edited" });
    await batch.commit();
  } catch {
    return { ok: false, error: "This task no longer exists." };
  }

  refresh();
  return { ok: true, message: "Saved." };
}

/** The admin or this task's editor changes the editing status. */
export async function updateEditingStatus(
  taskId: string,
  status: EditingStatus,
): Promise<FormResult> {
  const user = await requireUser();
  if (!isOneOf(EDITING_STATUSES, status)) return { ok: false, error: "Unknown status." };

  const ref = adminDb.collection("tasks").doc(taskId);
  const task = await ref.get();
  if (!task.exists) return { ok: false, error: "This task no longer exists." };

  const isEditor = task.get("editorId") === user.uid;
  if (user.role !== "admin" && !isEditor) {
    return { ok: false, error: "Only this task's editor can change its status." };
  }

  const batch = adminDb.batch();
  batch.update(ref, { editingStatus: status, updatedAt: FieldValue.serverTimestamp() });
  logActivity(batch, taskId, user, { type: "editing_status", status });
  await batch.commit();
  refresh();
  return { ok: true, message: "Status updated." };
}

/** Move a task to its next stage (or back). The only way a stage changes. */
export async function moveTask(taskId: string, transitionId: string): Promise<FormResult> {
  const user = await requireUser();
  const transition = TRANSITIONS.find((t) => t.id === transitionId);
  if (!transition) return { ok: false, error: "Unknown action." };

  const ref = adminDb.collection("tasks").doc(taskId);

  try {
    await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new Error("This task no longer exists.");

      if (snap.get("stage") !== transition.from) {
        throw new Error("This task has already moved. Reload the page.");
      }

      const people = {
        scriptWriterId: snap.get("scriptWriterId") ?? null,
        editorId: snap.get("editorId") ?? null,
        publisherId: snap.get("publisherId") ?? null,
      };
      if (!canRun(transition, people, user)) {
        throw new Error("It's not your turn on this task.");
      }

      // Some moves need their file first (Feature 7).
      if (transition.requiresFile && !snap.get(`files.${transition.requiresFile}.url`)) {
        const fileName = FILE_SLOT_LABELS[transition.requiresFile].toLowerCase();
        throw new Error(`Add the ${fileName} link first.`);
      }

      const update: Record<string, unknown> = {
        stage: transition.to,
        updatedAt: FieldValue.serverTimestamp(),
      };
      if (transition.editingStatus) update.editingStatus = transition.editingStatus;
      tx.update(ref, update);

      // History record, for the activity timeline in Feature 8.
      tx.set(ref.collection("activity").doc(), {
        type: "stage",
        action: transition.id,
        from: transition.from,
        to: transition.to,
        byUid: user.uid,
        byName: user.name,
        at: FieldValue.serverTimestamp(),
      });
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Something went wrong." };
  }

  refresh();
  return { ok: true, message: `Moved to ${STAGE_LABELS[transition.to]}.` };
}

/** The three people on a task, read from its Firestore document. */
function peopleOf(snap: DocumentSnapshot) {
  return {
    scriptWriterId: snap.get("scriptWriterId") ?? null,
    editorId: snap.get("editorId") ?? null,
    publisherId: snap.get("publisherId") ?? null,
  };
}

/** Save (or replace) the Drive link in one file slot. */
export async function setFileLink(taskId: string, slot: string, url: string): Promise<FormResult> {
  const user = await requireUser();
  if (!isOneOf(FILE_SLOTS, slot)) return { ok: false, error: "Unknown file slot." };

  const cleanUrl = url.trim();
  if (!isDriveUrl(cleanUrl)) {
    return { ok: false, error: "Paste a Google Drive or Google Docs link (https://drive.google.com/…)." };
  }

  const ref = adminDb.collection("tasks").doc(taskId);
  const snap = await ref.get();
  if (!snap.exists) return { ok: false, error: "This task no longer exists." };
  if (!canSetFile(slot, peopleOf(snap), user)) {
    const owner = ACTOR_LABELS[FILE_SLOT_OWNER[slot]];
    return { ok: false, error: `Only the ${owner.toLowerCase()} or the admin can add the ${FILE_SLOT_LABELS[slot]}.` };
  }

  const batch = adminDb.batch();
  batch.update(ref, {
    [`files.${slot}`]: { url: cleanUrl, byName: user.name, addedOn: todayInIndia() },
    updatedAt: FieldValue.serverTimestamp(),
  });
  logActivity(batch, taskId, user, { type: "file", action: "set", slot, url: cleanUrl });
  await batch.commit();

  refresh();
  return { ok: true, message: `${FILE_SLOT_LABELS[slot]} link saved.` };
}

/** Clear the link in one file slot. */
export async function removeFileLink(taskId: string, slot: string): Promise<FormResult> {
  const user = await requireUser();
  if (!isOneOf(FILE_SLOTS, slot)) return { ok: false, error: "Unknown file slot." };

  const ref = adminDb.collection("tasks").doc(taskId);
  const snap = await ref.get();
  if (!snap.exists) return { ok: false, error: "This task no longer exists." };
  if (!canSetFile(slot, peopleOf(snap), user)) {
    return { ok: false, error: "You can't remove this file." };
  }

  const batch = adminDb.batch();
  batch.update(ref, {
    [`files.${slot}`]: FieldValue.delete(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  logActivity(batch, taskId, user, { type: "file", action: "remove", slot });
  await batch.commit();

  refresh();
  return { ok: true, message: `${FILE_SLOT_LABELS[slot]} link removed.` };
}

/** Add one record to a task's history (Feature 8), as part of the caller's batch. */
function logActivity(
  batch: WriteBatch,
  taskId: string,
  user: { uid: string; name: string },
  entry: Record<string, unknown>,
) {
  const ref = adminDb.collection("tasks").doc(taskId).collection("activity").doc();
  batch.set(ref, { ...entry, byUid: user.uid, byName: user.name, at: FieldValue.serverTimestamp() });
}
