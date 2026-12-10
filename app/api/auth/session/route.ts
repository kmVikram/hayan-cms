// app/api/auth/session/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import type { DecodedIdToken } from "firebase-admin/auth";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { SESSION_COOKIE, SESSION_MAX_AGE_MS } from "@/lib/auth/constants";

const MAX_SIGN_IN_AGE_SECONDS = 5 * 60;

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

// function isSameOrigin(request: NextRequest) {
//   return request.headers.get("origin") === request.nextUrl.origin;
// }

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  // Behind App Hosting's proxy the app's own URL is internal,
  // so compare with the host the browser actually called.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return fail("bad_origin", 403);

  const body = await request.json().catch(() => null);
  const idToken = body?.idToken;
  if (typeof idToken !== "string") return fail("missing_token", 400);

  let decoded: DecodedIdToken;
  try {
    // Checked locally, no revocation round trip (~400ms): the token was minted
    // moments ago (see auth_time below) and the transaction checks `disabled`.
    decoded = await adminAuth.verifyIdToken(idToken);
  } catch {
    return fail("invalid_token", 401);
  }

  if (Date.now() / 1000 - decoded.auth_time > MAX_SIGN_IN_AGE_SECONDS) {
    return fail("stale_login", 401);
  }

  const email = decoded.email?.toLowerCase();
  if (!email || !decoded.email_verified) return fail("email_not_verified", 403);

  const userRef = adminDb.collection("users").doc(decoded.uid);
  const inviteRef = adminDb.collection("invites").doc(email);

  // Ask Google for the session cookie while the transaction runs; it is only
  // sent to the browser if the transaction says this person may sign in.
  const cookiePromise = adminAuth.createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE_MS });
  cookiePromise.catch(() => {}); // a failure is handled below; don't crash on an early return

  // A transaction, so two sign-ins at the same moment can't both use one invite.
  const outcome = await adminDb.runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef);
    if (userSnap.exists) {
      if (userSnap.get("disabled") === true) return "disabled" as const;
      tx.update(userRef, { lastLoginAt: FieldValue.serverTimestamp() });
      return { role: userSnap.get("role") as string };
    }

    const inviteSnap = await tx.get(inviteRef);
    if (!inviteSnap.exists) return "not_invited" as const;

    tx.set(userRef, {
      email,
      name: decoded.name ?? email.split("@")[0],
      photoURL: decoded.picture ?? null,
      role: inviteSnap.get("role"),
      disabled: false,
      createdAt: FieldValue.serverTimestamp(),
      lastLoginAt: FieldValue.serverTimestamp(),
    });
    tx.update(inviteRef, { acceptedAt: FieldValue.serverTimestamp(), uid: decoded.uid });
    return { role: inviteSnap.get("role") as string };
  });

  if (outcome === "not_invited") {
    // Firebase created an Auth account during sign-in; remove it so strangers leave no trace.
    await adminAuth.deleteUser(decoded.uid).catch(() => {});
    return fail("not_invited", 403);
  }
  if (outcome === "disabled") return fail("disabled", 403);

  let sessionCookie: string;
  try {
    sessionCookie = await cookiePromise;
  } catch {
    return fail("invalid_token", 401);
  }

  // Same rule as /dashboard, sent back so the browser can go straight there.
  const home = outcome.role === "admin" ? "/board" : "/my";
  const response = NextResponse.json({ ok: true, home });
  response.cookies.set(SESSION_COOKIE, sessionCookie, {
    maxAge: SESSION_MAX_AGE_MS / 1000, // cookies use seconds
    httpOnly: true, // JavaScript in the page can't read it
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "lax",
    path: "/",
  });
  return response;
}

export async function DELETE(request: NextRequest) {
  if (!isSameOrigin(request)) return fail("bad_origin", 403);

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}    

