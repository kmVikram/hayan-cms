// lib/auth/trusted-devices.ts
import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { cookies } from "next/headers";
import { adminDb } from "@/lib/firebase/admin";
import { DEVICE_COOKIE, DEVICE_MAX_AGE_MS } from "@/lib/auth/constants";

function devices(uid: string) {
  return adminDb.collection("users").doc(uid).collection("devices");
}

// Only the hash is stored, so reading the database doesn't give anyone a working cookie.
function hash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Has this browser passed the emailed code for this person in the last 30 days? */
export async function isTrustedDevice(uid: string): Promise<boolean> {
  const token = (await cookies()).get(DEVICE_COOKIE)?.value;
  if (!token) return false;
  const snap = await devices(uid).doc(hash(token)).get();
  const expiresAt = snap.get("expiresAt") as Timestamp | undefined;
  return expiresAt !== undefined && expiresAt.toMillis() > Date.now();
}

/** Skip the code on this browser for the next 30 days. */
export async function trustThisDevice(uid: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  await devices(uid).doc(hash(token)).set({
    createdAt: FieldValue.serverTimestamp(),
    expiresAt: Timestamp.fromMillis(Date.now() + DEVICE_MAX_AGE_MS),
  });
  (await cookies()).set(DEVICE_COOKIE, token, {
    maxAge: DEVICE_MAX_AGE_MS / 1000,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth", // only the sign-in routes ever need it
  });
}

/** Ask for a code again on every device this person uses. */
export async function forgetDevices(uid: string): Promise<void> {
  await adminDb.recursiveDelete(devices(uid));
}
