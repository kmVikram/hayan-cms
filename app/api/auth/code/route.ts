// app/api/auth/code/route.ts
import { NextResponse, type NextRequest } from "next/server";
import { checkAccess, findUid } from "@/lib/auth/complete-sign-in";
import { issueCode } from "@/lib/auth/login-codes";
import { isSameOrigin } from "@/lib/auth/same-origin";

const EMAIL_PATTERN = /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/;

/** Email sign-in, step one: send a code to this address if it's invited. */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json({ error: "bad_email" }, { status: 400 });
  }

  // Uninvited and disabled people get the same answer as everyone else, just no
  // email. Otherwise anyone could type addresses here to learn who is on the team.
  const access = await checkAccess(email, await findUid(email));
  const issued = await issueCode("email", email, { deliver: access === "ok" });
  if (!issued.ok) return NextResponse.json(issued, { status: issued.error === "email_not_sent" ? 502 : 429 });
  return NextResponse.json({ step: "code", challengeId: issued.challengeId });
}
