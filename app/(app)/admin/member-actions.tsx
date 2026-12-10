// app/(app)/admin/member-actions.tsx
"use client";

import { useState, useTransition } from "react";
import { changeRole, setMemberDisabled, type ActionResult } from "./actions";
import { ROLES, ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { Button } from "@/components/ui/button";

type Props = { uid: string; role: Role; disabled: boolean };

export function MemberActions({ uid, role, disabled }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Runs any of our actions and shows its error, if it returns one.
  function run(action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <select
          aria-label="Role"
          value={role}
          disabled={pending}
          onChange={(event) => run(() => changeRole(uid, event.target.value as Role))}
          className="h-8 rounded-md border bg-transparent px-2 text-sm"
        >
          {ROLES.map((option) => (
            <option key={option} value={option}>
              {ROLE_LABELS[option]}
            </option>
          ))}
        </select>

        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => run(() => setMemberDisabled(uid, !disabled))}
        >
          {disabled ? "Enable" : "Disable"}
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}