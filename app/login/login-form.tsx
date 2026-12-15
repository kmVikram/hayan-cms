// app/login/login-form.tsx
"use client";

import { useState } from "react";
import { signInWithPopup, type User } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase/client";
import { cancelSignIn, requestEmailCode, startGoogleSignIn, toMessage, type SignInStep } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { CodeStep } from "./code-step";

type Challenge = { id: string; email: string; user: User | null };

/** `next` is the page they were trying to open, already checked by the server. */
export function LoginForm({ next }: { next: string | null }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [popupDone, setPopupDone] = useState(false); // Google answered; waiting on our server
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [error, setError] = useState<string | null>(null);

  function continueWith(result: SignInStep, address: string, user: User | null) {
    if (result.step === "done") {
      // A full page load: one request, with the new cookie, straight to the page.
      window.location.replace(next ?? result.home);
      return;
    }
    setChallenge({ id: result.challengeId, email: address, user });
    setBusy(null);
  }

  async function signInWithGoogle() {
    setError(null);
    setBusy("google");
    try {
      const { user } = await signInWithPopup(auth, googleProvider);
      setPopupDone(true);
      continueWith(await startGoogleSignIn(user), user.email ?? "your email", user);
    } catch (e) {
      setError(toMessage(e));
      setBusy(null);
      await cancelSignIn();
    } finally {
      setPopupDone(false);
    }
  }

  async function signInWithEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    setError(null);
    setBusy("email");
    try {
      continueWith(await requestEmailCode(address), address, null);
    } catch (e) {
      setError(toMessage(e));
      setBusy(null);
    }
  }

  if (challenge) {
    const { user } = challenge;
    return (
      <Card className="w-full max-w-md brutal-shadow-lg">
        <CardHeader>
          <CardTitle className="text-3xl">Enter your code</CardTitle>
        </CardHeader>
        <CardContent>
          <CodeStep
            email={challenge.email}
            challengeId={challenge.id}
            user={user}
            next={next}
            onResend={() => (user ? startGoogleSignIn(user) : requestEmailCode(challenge.email))}
            onBack={() => {
              setChallenge(null);
              if (user) cancelSignIn();
            }}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md brutal-shadow-lg">
      <CardHeader>
        <CardTitle className="text-3xl">Sign in</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <Button size="lg" className="w-full" onClick={signInWithGoogle} disabled={busy !== null}>
          {popupDone ? "Signing you in…" : "Continue with Google"}
        </Button>

        <div className="flex items-center gap-3 text-xs font-bold uppercase">
          <div className="h-0.5 flex-1 bg-border" />
          or
          <div className="h-0.5 flex-1 bg-border" />
        </div>

        <form onSubmit={signInWithEmail} className="space-y-3">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@hayan.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" variant="outline" size="lg" className="w-full" disabled={busy !== null}>
            {busy === "email" ? "Sending…" : "Email me a code"}
          </Button>
        </form>

        {error && <Notice tone="error">{error}</Notice>}
      </CardContent>
    </Card>
  );
}
