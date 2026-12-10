// lib/auth/client.ts
import { signOut, type User } from "firebase/auth";
import { auth } from "@/lib/firebase/client";

export const EMAIL_FOR_SIGN_IN_KEY = "hayanEmailForSignIn";

const SERVER_MESSAGES: Record<string, string> = {
  not_invited: "This email hasn't been invited. Ask your admin for an invite.",
  disabled: "Your account has been disabled. Contact your admin.",
  stale_login: "Sign-in took too long. Please try again.",
  email_not_verified: "This email address isn't verified.",
};

export class SignInError extends Error {}

/** Exchange the Firebase user's ID token for our server session cookie. Returns the page to open next. */
export async function startSession(user: User): Promise<string> {
  const idToken = await user.getIdToken();
  const res = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });

  if (!res.ok) {
    const { error } = await res.json().catch(() => ({ error: "unknown" }));
    await signOut(auth);
    throw new SignInError(SERVER_MESSAGES[error] ?? "Sign-in failed. Please try again.");
  }

  const { home } = await res.json().catch(() => ({ home: null }));
  return typeof home === "string" && home.startsWith("/") ? home : "/dashboard";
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
    case "auth/invalid-action-code":
    case "auth/expired-action-code":
      return "This sign-in link has expired or was already used. Request a new one.";
    case "auth/invalid-email":
      return "That email address doesn't look right.";
    default:
      return "Something went wrong. Please try again.";
  }
}