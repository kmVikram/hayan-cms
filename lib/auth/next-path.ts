// lib/auth/next-path.ts
const BASE = "http://app.invalid"; // only used to parse relative paths

/**
 * The page to open after sign-in, or null if it isn't a path inside this app.
 * Without this check, /login?next=https://evil.example could send people elsewhere.
 */
export function safeNextPath(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/")) return null;
  try {
    // Parse it the way a browser would: "//evil.example" and "/\evil.example" are other sites.
    const url = new URL(value, BASE);
    if (url.origin !== BASE) return null;
    // ".." can leave a path that starts with "//", which browsers read as another site.
    if (url.pathname.startsWith("//")) return null;
    // These are never a destination; "/" and "/dashboard" only forward to the home page anyway.
    if (/^\/((login|api|dashboard)(\/|$)|$)/.test(url.pathname)) return null;
    return url.pathname + url.search;
  } catch {
    return null;
  }
}
