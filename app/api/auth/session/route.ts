// app/api/auth/session/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { adminAuth } from "@/lib/firebase/admin";
import { checkAccess, completeSignIn } from "@/lib/auth/complete-sign-in";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { verifyGoogleToken } from "@/lib/auth/google-token";
import { issueCode } from "@/lib/auth/login-codes";
import { isSameOrigin } from "@/lib/auth/same-origin";
import { isTrustedDevice } from "@/lib/auth/trusted-devices";

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

/** Google sign-in, step one. Signs in on a remembered device; otherwise emails a code. */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return fail("bad_origin", 403);

  const body = await request.json().catch(() => null);
  const idToken = body?.idToken;
  if (typeof idToken !== "string") return fail("missing_token", 400);

  const google = await verifyGoogleToken(idToken);
  if (!google.ok) return fail(google.error, google.status);
  const { person } = google;

  const [access, trusted] = await Promise.all([
    checkAccess(person.email, person.uid),
    isTrustedDevice(person.uid),
  ]);
  if (access === "not_invited") {
    // Firebase created an Auth account during sign-in; remove it so strangers leave no trace.
    await adminAuth.deleteUser(person.uid).catch(() => {});
  }
  if (access !== "ok") return fail(access, 403);

  if (trusted) {
    const result = await completeSignIn(person, idToken);
    if ("error" in result) return fail(result.error, result.error === "invalid_token" ? 401 : 403);
    return NextResponse.json({ step: "done", home: result.home });
  }

  const issued = await issueCode("google", person.email, { uid: person.uid });
  if (!issued.ok) return NextResponse.json(issued, { status: issued.error === "email_not_sent" ? 502 : 429 });
  return NextResponse.json({ step: "code", challengeId: issued.challengeId });
}

/** Sign out. The device stays remembered, so the next Google sign-in is one step. */
export async function DELETE(request: NextRequest) {
  if (!isSameOrigin(request)) return fail("bad_origin", 403);

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
