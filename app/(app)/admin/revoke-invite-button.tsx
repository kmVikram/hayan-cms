// app/(app)/admin/revoke-invite-button.tsx
"use client";

import { useState, useTransition } from "react";
import { revokeInvite } from "./actions";
import { Button } from "@/components/ui/button";

export function RevokeInviteButton({ email }: { email: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      const result = await revokeInvite(email);
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button size="sm" variant="outline" onClick={handleClick} disabled={pending}>
        {pending ? "Removing…" : "Remove"}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}