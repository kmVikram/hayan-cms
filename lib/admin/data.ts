// lib/admin/data.ts
import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { requireRole } from "@/lib/auth/session";
import type { Role } from "@/lib/auth/roles";

export type MemberRow = {
  uid: string;
  email: string;
  name: string;
  role: Role;
  disabled: boolean;
};

export type InviteRow = {
  email: string;
  role: Role;
};

/** Everyone who has signed in at least once, sorted by email. */
export async function listMembers(): Promise<MemberRow[]> {
  await requireRole("admin");
  const snap = await adminDb.collection("users").orderBy("email").get();

  // Turn each Firestore document into a plain object the page can use.
  return snap.docs.map((doc) => ({
    uid: doc.id,
    email: doc.get("email"),
    name: doc.get("name"),
    role: doc.get("role"),
    disabled: doc.get("disabled") === true,
  }));
}

/** Invites that nobody has used yet. */
export async function listPendingInvites(): Promise<InviteRow[]> {
  await requireRole("admin");
  const snap = await adminDb.collection("invites").get();

  return snap.docs
    .filter((doc) => !doc.get("acceptedAt")) // used invites have acceptedAt (Feature 1)
    .map((doc) => ({ email: doc.id, role: doc.get("role") }));
}