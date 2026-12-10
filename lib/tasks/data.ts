// lib/tasks/data.ts
import "server-only";
import { cache } from "react";
import type { DocumentSnapshot } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { requireRole, requireUser } from "@/lib/auth/session";
import type { Role } from "@/lib/auth/roles";
import { JOB_ROLES, type Task } from "./constants";

/** Copy only the fields we use out of a Firestore document. */
function toTask(doc: DocumentSnapshot): Task {
  return {
    id: doc.id,
    title: doc.get("title"),
    contentType: doc.get("contentType"),
    priority: doc.get("priority"),
    stage: doc.get("stage"),
    editingStatus: doc.get("editingStatus"),
    scriptWriterId: doc.get("scriptWriterId") ?? null,
    editorId: doc.get("editorId") ?? null,
    publisherId: doc.get("publisherId") ?? null,
    assignedDate: doc.get("assignedDate"),
    dueDate: doc.get("dueDate"),
    shootDate: doc.get("shootDate") ?? null,
    files: doc.get("files") ?? {}, // tasks made before Feature 7 have none
  };
}

/** Admin: every task. Everyone else: only tasks they're on. Soonest due first. */
export async function listMyTasks(): Promise<Task[]> {
  const user = await requireUser();
  const tasks = adminDb.collection("tasks");

  const snap =
    user.role === "admin"
      ? await tasks.get()
      : await tasks.where("memberIds", "array-contains", user.uid).get();

  // "2026-12-01" sorts before "2026-12-20" as plain text, so this is date order.
  return snap.docs.map(toTask).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/**
 * One task, or null if it doesn't exist or this user isn't allowed to see it.
 * cache(): the task page and listActivity() both ask for it; this reads it once per request.
 */
export const getTask = cache(async (id: string): Promise<Task | null> => {
  const user = await requireUser();
  const doc = await adminDb.collection("tasks").doc(id).get();
  if (!doc.exists) return null;

  const memberIds: string[] = doc.get("memberIds") ?? [];
  if (user.role !== "admin" && !memberIds.includes(user.uid)) return null;

  return toTask(doc);
});

export type Person = { uid: string; name: string };
export type PeopleForJobs = Record<keyof typeof JOB_ROLES, Person[]>;

/** Admin only: active members, grouped by the job they can do on a task. */
export async function listPeopleForJobs(): Promise<PeopleForJobs> {
  await requireRole("admin");
  const snap = await adminDb.collection("users").where("disabled", "==", false).get();

  const people = snap.docs.map((doc) => ({
    uid: doc.id,
    name: doc.get("name") as string,
    role: doc.get("role") as Role,
  }));

  const pick = (roles: readonly Role[]) =>
    people
      .filter((person) => roles.includes(person.role))
      .map(({ uid, name }) => ({ uid, name }))
      .sort((a, b) => a.name.localeCompare(b.name));

  return {
    scriptWriter: pick(JOB_ROLES.scriptWriter),
    editor: pick(JOB_ROLES.editor),
    publisher: pick(JOB_ROLES.publisher),
  };
}

/** Look up display names for a few user IDs. Missing IDs are skipped. */
export async function getNames(ids: (string | null)[]): Promise<Record<string, string>> {
  await requireUser();
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (unique.length === 0) return {};

  const refs = unique.map((id) => adminDb.collection("users").doc(id));
  const docs = await adminDb.getAll(...refs); // one round trip for all of them

  const names: Record<string, string> = {};
  for (const doc of docs) {
    if (doc.exists) names[doc.id] = doc.get("name");
  }
  return names;
}