// lib/auth/login-codes.ts
import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { sendLoginCode } from "@/lib/email/send";
import {
  CODE_LENGTH,
  CODE_MAX_AGE_MS,
  CODE_MAX_SENDS_PER_HOUR,
  CODE_MAX_TRIES,
  CODE_RESEND_SECONDS,
} from "@/lib/auth/constants";

/** google = second step after Google. email = the person typed their address. */
export type CodeMethod = "google" | "email";

export type IssueResult =
  | { ok: true; challengeId: string }
  | { ok: false; error: "too_soon" | "too_many_codes"; retryAfter: number }
  | { ok: false; error: "email_not_sent" };

export type CheckResult =
  | { ok: true; email: string }
  | { ok: false; error: "wrong_code"; triesLeft: number }
  | { ok: false; error: "too_many_tries" | "code_expired" };

const HOUR_MS = 60 * 60 * 1000;

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

// The nonce is different for every code, so equal codes never have equal hashes.
function hashCode(nonce: string, code: string) {
  return sha256(`${nonce}:${code}`);
}

/**
 * Make a new code and email it. There is one record per email and method, so a
 * new code replaces the old one and the send limits can't be dodged.
 *
 * `deliver: false` does everything except send. It's used for addresses that
 * aren't invited, so the answer looks the same and nobody can probe the team list.
 */
export async function issueCode(
  method: CodeMethod,
  email: string,
  { uid = null, deliver = true }: { uid?: string | null; deliver?: boolean } = {},
): Promise<IssueResult> {
  const id = sha256(`${method}:${email}`);
  const ref = adminDb.collection("loginCodes").doc(id);
  const nonce = randomBytes(16).toString("hex");
  const code = String(randomInt(0, 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, "0");

  const limited = await adminDb.runTransaction(async (tx) => {
    const old = (await tx.get(ref)).data();
    const now = Date.now();

    const waitMs = (old?.lastSentAt ?? 0) + CODE_RESEND_SECONDS * 1000 - now;
    if (waitMs > 0) {
      return { ok: false, error: "too_soon", retryAfter: Math.ceil(waitMs / 1000) } as const;
    }

    const sameHour = old !== undefined && now - old.windowStart < HOUR_MS;
    const sends = sameHour ? old.sends : 0;
    if (sends >= CODE_MAX_SENDS_PER_HOUR) {
      const retryAfter = Math.ceil((old!.windowStart + HOUR_MS - now) / 1000);
      return { ok: false, error: "too_many_codes", retryAfter } as const;
    }

    tx.set(ref, {
      method,
      email,
      uid,
      nonce,
      codeHash: hashCode(nonce, code),
      tries: 0,
      expiresAt: now + CODE_MAX_AGE_MS,
      lastSentAt: now,
      windowStart: sameHour ? old.windowStart : now,
      sends: sends + 1,
      // Lets a Firestore TTL policy on this field clear out old records.
      deleteAt: Timestamp.fromMillis(now + 24 * HOUR_MS),
    });
    return null;
  });
  if (limited) return limited;

  if (deliver) {
    try {
      await sendLoginCode(email, code);
    } catch (error) {
      console.error("Sign-in code email failed:", error);
      // Nothing arrived, so don't make them wait a minute to try again.
      await ref.update({ lastSentAt: 0, nonce: null }).catch(() => {});
      return { ok: false, error: "email_not_sent" };
    }
  }

  return { ok: true, challengeId: `${id}.${nonce}` };
}

/** Check a typed code. A correct code works once; too many wrong tries cancel it. */
export async function checkCode(
  method: CodeMethod,
  challengeId: string,
  code: string,
  uid: string | null = null,
): Promise<CheckResult> {
  const [id, nonce] = challengeId.split(".");
  if (!/^[0-9a-f]{64}$/.test(id) || !/^[0-9a-f]{32}$/.test(nonce ?? "")) {
    return { ok: false, error: "code_expired" };
  }
  const ref = adminDb.collection("loginCodes").doc(id);

  // A transaction, so parallel guesses can't all count as the same try.
  return adminDb.runTransaction(async (tx): Promise<CheckResult> => {
    const saved = (await tx.get(ref)).data();
    if (
      !saved ||
      saved.nonce !== nonce || // replaced by a newer code, or already used
      saved.method !== method ||
      saved.uid !== uid ||
      saved.expiresAt <= Date.now()
    ) {
      return { ok: false, error: "code_expired" };
    }
    if (saved.tries >= CODE_MAX_TRIES) return { ok: false, error: "too_many_tries" };

    const matches = timingSafeEqual(
      Buffer.from(hashCode(nonce, code), "hex"),
      Buffer.from(saved.codeHash, "hex"),
    );
    if (!matches) {
      const tries = saved.tries + 1;
      tx.update(ref, { tries });
      return tries >= CODE_MAX_TRIES
        ? { ok: false, error: "too_many_tries" }
        : { ok: false, error: "wrong_code", triesLeft: CODE_MAX_TRIES - tries };
    }

    tx.update(ref, { nonce: null }); // used up
    return { ok: true, email: saved.email };
  });
}
