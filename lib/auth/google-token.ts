// lib/auth/google-token.ts
import "server-only";
import type { DecodedIdToken } from "firebase-admin/auth";
import { adminAuth } from "@/lib/firebase/admin";
import type { Person } from "@/lib/auth/complete-sign-in";

// Long enough to wait for the code, ask for a second one and type it.
const MAX_SIGN_IN_AGE_SECONDS = 20 * 60;

type Result =
  | { ok: true; person: Person }
  | { ok: false; error: "invalid_token" | "stale_login" | "email_not_verified"; status: number };

/** Check the ID token the browser got from Google sign-in. */
export async function verifyGoogleToken(idToken: string): Promise<Result> {
  let decoded: DecodedIdToken;
  try {
    // Checked locally, no revocation round trip (~400ms): the token was minted
    // moments ago (see auth_time below) and the sign-in checks `disabled`.
    decoded = await adminAuth.verifyIdToken(idToken);
  } catch {
    return { ok: false, error: "invalid_token", status: 401 };
  }

  // Only Google counts as step one. Without this, an old email link or a
  // password account made straight through Firebase could be used instead.
  if (decoded.firebase.sign_in_provider !== "google.com") {
    return { ok: false, error: "invalid_token", status: 401 };
  }
  if (Date.now() / 1000 - decoded.auth_time > MAX_SIGN_IN_AGE_SECONDS) {
    return { ok: false, error: "stale_login", status: 401 };
  }
  const email = decoded.email?.toLowerCase();
  if (!email || !decoded.email_verified) {
    return { ok: false, error: "email_not_verified", status: 403 };
  }
  return { ok: true, person: { uid: decoded.uid, email, name: decoded.name, picture: decoded.picture } };
}
