// app/(app)/admin/actions.ts
"use server";

import { refresh } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { requireRole } from "@/lib/auth/session";
import { forgetDevices } from "@/lib/auth/trusted-devices";
import { ROLES, ROLE_LABELS, type Role } from "@/lib/auth/roles";

export type ActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string }
  | null;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** True only for one of our 7 role names. */
function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** Add someone to the invite list. Called by the invite form (Step 3). */
export async function inviteUser(
  _previous: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const admin = await requireRole("admin");

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = formData.get("role");
  if (!EMAIL_PATTERN.test(email)) return { ok: false, error: "Enter a valid email address." };
  if (!isRole(role)) return { ok: false, error: "Choose a role." };

  // Already a member? Change their role in the list below instead.
  const existing = await adminDb.collection("users").where("email", "==", email).limit(1).get();
  if (!existing.empty) return { ok: false, error: "This person is already a member." };

  await adminDb.collection("invites").doc(email).set({
    role,
    invitedBy: admin.email,
    createdAt: FieldValue.serverTimestamp(),
  });

  refresh();
  return { ok: true, message: `Invited ${email} as ${ROLE_LABELS[role]}.` };
}

/** Remove an invite that hasn't been used yet. */
export async function revokeInvite(email: string): Promise<ActionResult> {
  await requireRole("admin");

  const ref = adminDb.collection("invites").doc(email);
  const snap = await ref.get();
  if (!snap.exists || snap.get("acceptedAt")) {
    return { ok: false, error: "This invite no longer exists." };
  }

  await ref.delete();
  refresh();
  return { ok: true, message: `Removed the invite for ${email}.` };
}

/** Give a member a different role. */
export async function changeRole(uid: string, role: Role): Promise<ActionResult> {
  const admin = await requireRole("admin");
  if (uid === admin.uid) return { ok: false, error: "You can't change your own role." };
  if (!isRole(role)) return { ok: false, error: "Unknown role." };

  try {
    await adminDb.collection("users").doc(uid).update({ role });
  } catch {
    return { ok: false, error: "This member no longer exists." };
  }

  refresh();
  return { ok: true, message: `Role changed to ${ROLE_LABELS[role]}.` };
}

/** Disable (or re-enable) a member. */
export async function setMemberDisabled(uid: string, disabled: boolean): Promise<ActionResult> {
  const admin = await requireRole("admin");
  if (uid === admin.uid) return { ok: false, error: "You can't disable yourself." };

  try {
    await adminDb.collection("users").doc(uid).update({ disabled });
    if (disabled) {
      // Ends every session they have, on every device.
      await adminAuth.revokeRefreshTokens(uid);
      // If they're enabled again later, they start with an emailed code.
      await forgetDevices(uid);
    }
  } catch {
    return { ok: false, error: "This member no longer exists." };
  }

  refresh();
  return { ok: true, message: disabled ? "Member disabled." : "Member enabled." };
}