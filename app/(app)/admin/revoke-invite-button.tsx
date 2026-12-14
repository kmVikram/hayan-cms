// app/(app)/admin/revoke-invite-button.tsx
"use client";

import { useState, useTransition } from "react";
import { revokeInvite } from "./actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export function RevokeInviteButton({ email }: { email: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    if (!window.confirm(`Remove the invite for ${email}?`)) return;
    setError(null);
    startTransition(async () => {
      const result = await revokeInvite(email);
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-2 sm:items-end">
      <Button variant="destructive" onClick={handleClick} disabled={pending}>
        {pending ? "Removing…" : "Remove"}
      </Button>
      {error && <Notice tone="error" size="sm">{error}</Notice>}
    </div>
  );
}