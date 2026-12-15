// lib/auth/same-origin.ts
import type { NextRequest } from "next/server";

/** True when the request came from our own pages, not from another site. */
export function isSameOrigin(request: NextRequest): boolean {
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
