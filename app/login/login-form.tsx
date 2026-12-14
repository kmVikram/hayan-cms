// app/login/login-form.tsx
"use client";

import { useState } from "react";
import { signInWithPopup, sendSignInLinkToEmail } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase/client";
import { startSession, toMessage, EMAIL_FOR_SIGN_IN_KEY } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [signingIn, setSigningIn] = useState(false); // Google sign-in under way
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signInWithGoogle() {
    setError(null);
    setBusy(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      setSigningIn(true); // popup closed; now waiting on our server
      const home = await startSession(credential.user);
      // A full page load: one request, with the new cookie, straight to the home page.
      window.location.replace(home);
    } catch (e) {
      setError(toMessage(e));
      setBusy(false);
      setSigningIn(false);
    }
  }

  async function sendEmailLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    setError(null);
    setBusy(true);
    try {
      await sendSignInLinkToEmail(auth, address, {
        url: `${window.location.origin}/login/finish`, // where the link sends them
        handleCodeInApp: true, // required for email-link sign-in
      });
      window.localStorage.setItem(EMAIL_FOR_SIGN_IN_KEY, address);
      setSentTo(address);
    } catch (e) {
      setError(toMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="w-full max-w-md brutal-shadow-lg">
      <CardHeader>
        <CardTitle className="text-3xl">Sign in</CardTitle>
        <CardDescription className="text-base">Invite only. Use the email your admin invited.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <Button size="lg" className="w-full" onClick={signInWithGoogle} disabled={busy}>
          {signingIn ? "Signing you in…" : "Continue with Google"}
        </Button>

        <div className="flex items-center gap-3 text-xs font-bold uppercase">
          <div className="h-0.5 flex-1 bg-border" />
          or use your email
          <div className="h-0.5 flex-1 bg-border" />
        </div>

        {sentTo ? (
          <Notice tone="success">
            We sent a sign-in link to <strong>{sentTo}</strong>. Open it on this device to
            continue. Check spam if you don&apos;t see it in a minute.
          </Notice>
        ) : (
          <form onSubmit={sendEmailLink} className="space-y-3">
            <Label htmlFor="email">Work email</Label>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@hayan.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" variant="outline" size="lg" className="w-full" disabled={busy}>
              Email me a sign-in link
            </Button>
          </form>
        )}

        {error && <Notice tone="error">{error}</Notice>}
      </CardContent>
    </Card>
  );
}