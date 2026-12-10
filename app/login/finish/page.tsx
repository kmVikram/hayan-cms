// app/login/finish/page.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { isSignInWithEmailLink, signInWithEmailLink } from "firebase/auth";
import { auth } from "@/lib/firebase/client";
import { startSession, toMessage, EMAIL_FOR_SIGN_IN_KEY } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Status = "checking" | "need-email" | "signing-in" | "error";

export default function FinishSignInPage() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("checking");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  async function finish(address: string) {
    setStatus("signing-in");
    try {
      const credential = await signInWithEmailLink(auth, address, window.location.href);
      window.localStorage.removeItem(EMAIL_FOR_SIGN_IN_KEY);
      const home = await startSession(credential.user);
      // A full page load: one request, with the new cookie, straight to the home page.
      window.location.replace(home);
    } catch (e) {
      setError(toMessage(e));
      setStatus("error");
    }
  }

  useEffect(() => {
    // React runs effects twice in development; a link can only be used once.
    if (started.current) return;
    started.current = true;

    async function run() {
      if (!isSignInWithEmailLink(auth, window.location.href)) {
        setError("This isn't a valid sign-in link. Request a new one from the login page.");
        setStatus("error");
        return;
      }
      const saved = window.localStorage.getItem(EMAIL_FOR_SIGN_IN_KEY);
      if (saved) await finish(saved);
      else setStatus("need-email"); // opened on a different device
    }
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-4">
        {status === "checking" || status === "signing-in" ? (
          <p className="text-sm text-muted-foreground">Signing you in…</p>
        ) : null}

        {status === "need-email" && (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              finish(email.trim().toLowerCase());
            }}
          >
            <Label htmlFor="email">Confirm your email to finish signing in</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" className="w-full">
              Continue
            </Button>
          </form>
        )}

        {status === "error" && (
          <>
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" onClick={() => router.replace("/login")}>
              Back to login
            </Button>
          </>
        )}
      </div>
    </main>
  );
}