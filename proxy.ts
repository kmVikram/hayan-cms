// proxy.ts (project root, next to package.json)
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { safeNextPath } from "@/lib/auth/next-path";

export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    const login = new URL("/login", request.url);
    // Remember where they were going, e.g. a task link someone shared.
    const next = safeNextPath(request.nextUrl.pathname + request.nextUrl.search);
    if (next) login.searchParams.set("next", next);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  // Run on every page except login, API routes, Next.js assets and static files.
  matcher: ["/((?!login|api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
