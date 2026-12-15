// app/api/auth/code/verify/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { checkAccess, completeSignIn, findUid, signInByEmail, type Person } from "@/lib/auth/complete-sign-in";
import { CODE_LENGTH } from "@/lib/auth/constants";
import { verifyGoogleToken } from "@/lib/auth/google-token";
import { checkCode } from "@/lib/auth/login-codes";
import { isSameOrigin } from "@/lib/auth/same-origin";
import { trustThisDevice } from "@/lib/auth/trusted-devices";

const CODE_PATTERN = new RegExp(`^\\d{${CODE_LENGTH}}$`);

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

/**
 * Step two: check the code, then sign in. After Google, the same ID token comes
 * along again, so a code alone never opens a Google person's account.
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return fail("bad_origin", 403);

  const body = await request.json().catch(() => null);
  const { challengeId, code, idToken, remember } = body ?? {};
  if (typeof challengeId !== "string" || typeof code !== "string" || !CODE_PATTERN.test(code)) {
    return fail("bad_request", 400);
  }

  let person: Person;
  let sessionToken: string;

  if (idToken !== undefined) {
    if (typeof idToken !== "string") return fail("missing_token", 400);
    const google = await verifyGoogleToken(idToken);
    if (!google.ok) return fail(google.error, google.status);

    const checked = await checkCode("google", challengeId, code, google.person.uid);
    if (!checked.ok) return NextResponse.json(checked, { status: 400 });
    person = google.person;
    sessionToken = idToken;
  } else {
    const checked = await checkCode("email", challengeId, code);
    if (!checked.ok) return NextResponse.json(checked, { status: 400 });

    // Check again before creating a Firebase account: the invite may be gone by now.
    const access = await checkAccess(checked.email, await findUid(checked.email));
    if (access !== "ok") return fail(access, 403);
    const signedIn = await signInByEmail(checked.email);
    person = { uid: signedIn.uid, email: checked.email };
    sessionToken = signedIn.idToken;
  }

  const result = await completeSignIn(person, sessionToken);
  if ("error" in result) return fail(result.error, result.error === "invalid_token" ? 401 : 403);

  // Google only: for an email sign-in the code is the sole proof, so it's never skipped.
  if (idToken !== undefined && remember === true) {
    await trustThisDevice(person.uid).catch((error) => {
      console.error("Couldn't remember the device:", error); // they're still signed in
    });
  }

  return NextResponse.json({ step: "done", home: result.home });
}
