// lib/auth/session.ts
import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import type { AppUser, Role } from "@/lib/auth/roles";
import { connection } from "next/server";

export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  await connection(); // run at request time, not during prerender
  const cookieStore = await cookies(); // async since Next.js 15
  const session = cookieStore.get(SESSION_COOKIE)?.value;
  if (!session) return null;

  try {
    // Checked locally against Google's cached keys: no network call. We skip
    // Firebase's revocation check (a ~400ms round trip on every page) because the
    // `disabled` flag below already blocks members an admin has disabled.
    const decoded = await adminAuth.verifySessionCookie(session);
    const snap = await adminDb.collection("users").doc(decoded.uid).get();
    if (!snap.exists || snap.get("disabled") === true) return null;

    const data = snap.data()!;
    return {
      uid: decoded.uid,
      email: data.email,
      name: data.name,
      photoURL: data.photoURL ?? null,
      role: data.role,
    };
  } catch {
    return null; // expired, revoked or tampered cookie
  }
});

/** Use at the top of every protected page. Sends signed-out users to /login. */
export async function requireUser(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Like requireUser, but also checks the role. Others go back to the dashboard. */
export async function requireRole(...roles: Role[]): Promise<AppUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/dashboard");
  return user;
}