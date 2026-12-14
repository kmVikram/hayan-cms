// app/(app)/admin/member-actions.tsx
"use client";

import { useState, useTransition } from "react";
import { changeRole, setMemberDisabled, type ActionResult } from "./actions";
import { ROLES, ROLE_LABELS, type Role } from "@/lib/auth/roles";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Select } from "@/components/ui/select";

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
    <div className="flex flex-col gap-2 md:items-end">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Select
          aria-label="Role"
          value={role}
          disabled={pending}
          onChange={(event) => run(() => changeRole(uid, event.target.value as Role))}
          className="sm:w-56"
        >
          {ROLES.map((option) => (
            <option key={option} value={option}>
              {ROLE_LABELS[option]}
            </option>
          ))}
        </Select>

        <Button
          disabled={pending}
          variant={disabled ? "outline" : "destructive"}
          onClick={() => {
            // Disabling locks someone out, so ask first. Enabling needs no check.
            if (disabled || window.confirm("Disable this member? They won't be able to sign in.")) {
              run(() => setMemberDisabled(uid, !disabled));
            }
          }}
        >
          {pending ? "Saving…" : disabled ? "Enable" : "Disable"}
        </Button>
      </div>
      {error && <Notice tone="error" size="sm">{error}</Notice>}
    </div>
  );
}