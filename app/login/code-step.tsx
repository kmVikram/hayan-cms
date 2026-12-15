// app/login/code-step.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { SignInError, toMessage, verifyCode, type SignInStep } from "@/lib/auth/client";
import { CODE_LENGTH, CODE_RESEND_SECONDS } from "@/lib/auth/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";

type Props = {
  email: string;
  challengeId: string;
  /** The Google user, or null when they signed in by typing their email. */
  user: User | null;
  /** Where to go afterwards; null = the person's home page. */
  next: string | null;
  /** Sends a new code. */
  onResend: () => Promise<SignInStep>;
  onBack: () => void;
};

/** Step two: type the emailed code. It checks itself at the last digit. */
export function CodeStep({ email, challengeId: firstChallengeId, user, next, onResend, onBack }: Props) {
  const [challengeId, setChallengeId] = useState(firstChallengeId);
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"typing" | "checking" | "done">("typing");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(CODE_RESEND_SECONDS);
  const input = useRef<HTMLInputElement>(null);
  const busy = useRef(false); // stops a paste + Enter from sending the code twice

  useEffect(() => {
    input.current?.focus();
  }, []);

  // Count down to the next allowed code.
  const waiting = waitSeconds > 0;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setWaitSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [waiting]);

  async function check(value: string) {
    if (busy.current || value.length !== CODE_LENGTH) return;
    busy.current = true;
    setError(null);
    setResent(false);
    setStatus("checking");
    try {
      const { home } = await verifyCode({ challengeId, code: value, user, remember });
      setStatus("done");
      // A full page load: one request, with the new cookie, straight to the page.
      window.location.replace(next ?? home);
    } catch (e) {
      busy.current = false;
      setStatus("typing");
      setError(toMessage(e));
      // Keep the digits only when the code itself wasn't judged, so they can retry.
      if (e instanceof SignInError && e.code !== "network" && e.code !== "unknown") setCode("");
      input.current?.focus();
    }
  }

  function handleChange(value: string) {
    if (status !== "typing") return;
    // Pasted codes may carry spaces or dashes: "123 456".
    const digits = value.replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(digits);
    if (digits) setError(null);
    if (digits.length === CODE_LENGTH && digits !== code) check(digits);
  }

  async function resend() {
    setError(null);
    setResent(false);
    setResending(true);
    try {
      const result = await onResend();
      if (result.step === "done") {
        window.location.replace(next ?? result.home);
        return;
      }
      setChallengeId(result.challengeId);
      setCode("");
      setResent(true);
      setWaitSeconds(CODE_RESEND_SECONDS);
    } catch (e) {
      setError(toMessage(e));
      if (e instanceof SignInError && e.retryAfter) setWaitSeconds(e.retryAfter);
    } finally {
      setResending(false);
      input.current?.focus();
    }
  }

  const locked = status !== "typing";

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        check(code);
      }}
    >
      <p id="code-help" className="text-base">
        Check <strong className="break-all">{email}</strong> for a {CODE_LENGTH}-digit code.
      </p>

      {/* Above the code box, because the last digit submits the form. */}
      {user && (
        <Label className="min-h-11 cursor-pointer leading-snug">
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-black"
            checked={remember}
            disabled={locked}
            onChange={(e) => setRemember(e.target.checked)}
          />
          Remember this device for 30 days
        </Label>
      )}

      <div className="space-y-3">
        <Label htmlFor="code">Code</Label>
        <Input
          ref={input}
          id="code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-describedby="code-help"
          aria-invalid={error ? true : undefined}
          readOnly={locked} // not `disabled`: that would lose the cursor
          value={code}
          onChange={(e) => handleChange(e.target.value)}
          className="h-16 text-center text-3xl font-bold tracking-[0.35em] tabular-nums md:text-3xl pointer-coarse:h-16"
        />
        <Button type="submit" size="lg" className="w-full" disabled={locked || code.length !== CODE_LENGTH}>
          {status === "checking" ? "Checking…" : status === "done" ? "You're in" : "Continue"}
        </Button>
        <p role="status" className="sr-only">
          {status === "checking" ? "Checking your code" : status === "done" ? "You're in. Opening Hayan CMS." : ""}
        </p>
      </div>

      {error && <Notice tone="error">{error}</Notice>}
      {resent && <Notice tone="success">New code sent.</Notice>}

      <p className="text-sm text-muted-foreground">No email? Check spam, or ask your admin.</p>

      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="outline" onClick={resend} disabled={locked || resending || waiting}>
          {resending ? "Sending…" : waiting ? `Resend in ${formatWait(waitSeconds)}` : "Resend"}
        </Button>
        <Button type="button" variant="ghost" onClick={onBack} disabled={locked}>
          Back
        </Button>
      </div>
    </form>
  );
}

function formatWait(seconds: number) {
  return seconds < 90 ? `${seconds}s` : `${Math.ceil(seconds / 60)} min`;
}
