// lib/auth/complete-sign-in.ts
import "server-only";
import { cookies } from "next/headers";
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { SESSION_COOKIE, SESSION_MAX_AGE_MS } from "@/lib/auth/constants";

export type Access = "ok" | "not_invited" | "disabled";

export type Person = {
  uid: string;
  email: string;
  name?: string;
  picture?: string;
};

/** May this person sign in? Read-only: nothing is created before they pass the code. */
export async function checkAccess(email: string, uid: string | null): Promise<Access> {
  const [user, invite] = await Promise.all([
    uid ? adminDb.collection("users").doc(uid).get() : null,
    adminDb.collection("invites").doc(email).get(),
  ]);
  if (user?.exists) return user.get("disabled") === true ? "disabled" : "ok";
  return invite.exists ? "ok" : "not_invited";
}

/**
 * The last step, once every check has passed: create the member from their
 * invite on a first sign-in, then set the session cookie.
 */
export async function completeSignIn(
  person: Person,
  idToken: string,
): Promise<{ home: string } | { error: "not_invited" | "disabled" | "invalid_token" }> {
  const userRef = adminDb.collection("users").doc(person.uid);
  const inviteRef = adminDb.collection("invites").doc(person.email);

  // Ask Google for the session cookie while the transaction runs; it is only
  // sent to the browser if the transaction says this person may sign in.
  const cookiePromise = adminAuth.createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE_MS });
  cookiePromise.catch(() => {}); // a failure is handled below; don't crash on an early return

  // A transaction, so two sign-ins at the same moment can't both use one invite.
  const outcome = await adminDb.runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef);
    if (userSnap.exists) {
      if (userSnap.get("disabled") === true) return { error: "disabled" as const };
      tx.update(userRef, { lastLoginAt: FieldValue.serverTimestamp() });
      return { role: userSnap.get("role") as string };
    }

    const inviteSnap = await tx.get(inviteRef);
    if (!inviteSnap.exists) return { error: "not_invited" as const };

    tx.set(userRef, {
      email: person.email,
      name: person.name ?? person.email.split("@")[0],
      photoURL: person.picture ?? null,
      role: inviteSnap.get("role"),
      disabled: false,
      createdAt: FieldValue.serverTimestamp(),
      lastLoginAt: FieldValue.serverTimestamp(),
    });
    tx.update(inviteRef, { acceptedAt: FieldValue.serverTimestamp(), uid: person.uid });
    return { role: inviteSnap.get("role") as string };
  });
  if ("error" in outcome) return { error: outcome.error! };

  let sessionCookie: string;
  try {
    sessionCookie = await cookiePromise;
  } catch {
    return { error: "invalid_token" };
  }

  (await cookies()).set(SESSION_COOKIE, sessionCookie, {
    maxAge: SESSION_MAX_AGE_MS / 1000, // cookies use seconds
    httpOnly: true, // JavaScript in the page can't read it
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "lax",
    path: "/",
  });

  // Same rule as /dashboard, sent back so the browser can go straight there.
  return { home: outcome.role === "admin" ? "/board" : "/my" };
}

/** The Firebase account for an email address, or null if it has none yet. */
export async function findUid(email: string): Promise<string | null> {
  try {
    return (await adminAuth.getUserByEmail(email)).uid;
  } catch (error) {
    if ((error as { code?: string }).code === "auth/user-not-found") return null;
    throw error;
  }
}

/** Sign in someone who proved their address with a code: returns their uid and an ID token. */
export async function signInByEmail(email: string): Promise<{ uid: string; idToken: string }> {
  const uid =
    (await findUid(email)) ?? (await adminAuth.createUser({ email, emailVerified: true })).uid;
  const token = await adminAuth.createCustomToken(uid);

  // The Admin SDK can't turn a custom token into an ID token, so ask Firebase's API.
  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const host = emulator ? `http://${emulator}/` : "https://";
  const response = await fetch(
    `${host}identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, returnSecureToken: true }),
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!response.ok) {
    throw new Error(`Custom token exchange failed (${response.status}): ${(await response.text()).slice(0, 300)}`);
  }
  const { idToken } = (await response.json()) as { idToken: string };
  return { uid, idToken };
}
