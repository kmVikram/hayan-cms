// app/(app)/admin/invite-form.tsx
"use client";

import { useActionState } from "react";
import { inviteUser, type ActionResult } from "./actions";
import { ROLES, ROLE_LABELS } from "@/lib/auth/roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { Select } from "@/components/ui/select";

export function InviteForm() {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(inviteUser, null);

  return (
    <div className="space-y-3">
      <form
        action={formAction}
        className="flex flex-col gap-4 rounded-md brutal-border brutal-shadow bg-card p-4 md:flex-row md:items-end"
      >
        <div className="flex-1 space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required placeholder="name@example.com" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="role">Role</Label>
          <Select id="role" name="role" required defaultValue="" className="md:w-56">
            <option value="" disabled>
              Choose a role
            </option>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </Select>
        </div>

        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add invite"}
        </Button>
      </form>

      <div aria-live="polite">
        {state?.ok === true && <Notice tone="success">{state.message}</Notice>}
        {state?.ok === false && <Notice tone="error">{state.error}</Notice>}
      </div>
    </div>
  );
}