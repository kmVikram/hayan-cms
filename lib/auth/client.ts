// lib/auth/client.ts
import { signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase/client";

/** done = signed in, open `home`. code = a code was emailed, ask for it. */
export type SignInStep =
  | { step: "done"; home: string }
  | { step: "code"; challengeId: string };

type ServerError = { error?: string; retryAfter?: number; triesLeft?: number };

/** A sign-in problem with a message that's ready to show. */
export class SignInError extends Error {
  code: string;
  retryAfter?: number; // seconds until another code can be sent

  constructor(details: ServerError) {
    super(serverMessage(details));
    this.code = details.error ?? "unknown";
    this.retryAfter = details.retryAfter;
  }
}

function wait(seconds = 60) {
  if (seconds < 90) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  return `${Math.ceil(seconds / 60)} minutes`;
}

function serverMessage({ error, retryAfter, triesLeft }: ServerError): string {
  switch (error) {
    case "not_invited":
      return "This email doesn't have access. Ask your admin.";
    case "disabled":
      return "Your account is turned off. Ask your admin.";
    case "stale_login":
      return "Sign-in took too long. Please start again.";
    case "email_not_verified":
      return "This email address isn't verified.";
    case "bad_email":
      return "That email address doesn't look right.";
    case "wrong_code":
      return `Wrong code. ${triesLeft} ${triesLeft === 1 ? "try" : "tries"} left.`;
    case "too_many_tries":
      return "Too many wrong tries. Get a new code.";
    case "code_expired":
      return "This code no longer works. Get a new one.";
    case "too_soon":
      return `We just sent a code. Try again in ${wait(retryAfter)}.`;
    case "too_many_codes":
      return `Too many codes. Try again in ${wait(retryAfter)}.`;
    case "email_not_sent":
      return "We couldn't send the code. Try again.";
    case "network":
      return "No connection. Check your internet and try again.";
    default:
      return "Sign-in failed. Please try again.";
  }
}

async function post<T>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new SignInError({ error: "network" });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new SignInError(data);
  return data;
}

/** Google, step one: a remembered device is signed in; any other gets a code by email. */
export async function startGoogleSignIn(user: User): Promise<SignInStep> {
  return post("/api/auth/session", { idToken: await user.getIdToken() });
}

/** Email, step one: send a code to this address. Also used to send another. */
export async function requestEmailCode(email: string): Promise<SignInStep> {
  return post("/api/auth/code", { email });
}

/** Step two, for both. `user` is the Google user, or null for an email sign-in. */
export async function verifyCode(input: {
  challengeId: string;
  code: string;
  user: User | null;
  remember: boolean;
}): Promise<{ home: string }> {
  const { challengeId, code, user, remember } = input;
  return post("/api/auth/code/verify", {
    challengeId,
    code,
    ...(user && { idToken: await user.getIdToken(), remember }),
  });
}

/** Forget the Google user when they stop half way. */
export async function cancelSignIn() {
  await signOut(auth).catch(() => {});
}

/** Clear the server cookie and sign the browser SDK out. */
export async function endSession() {
  await fetch("/api/auth/session", { method: "DELETE" });
  await signOut(auth);
}

/** Turn any sign-in error into one short sentence for the user. */
export function toMessage(error: unknown): string {
  if (error instanceof SignInError) return error.message;
  const code = (error as { code?: string })?.code;
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "The sign-in window was closed before finishing.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in window. Allow pop-ups for this site.";
    case "auth/network-request-failed":
      return "No connection. Check your internet and try again.";
    default:
      return "Something went wrong. Please try again.";
  }
}
