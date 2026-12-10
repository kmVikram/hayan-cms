// app/(app)/admin/invite-form.tsx
"use client";

import { useActionState } from "react";
import { inviteUser, type ActionResult } from "./actions";
import { ROLES, ROLE_LABELS } from "@/lib/auth/roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function InviteForm() {
  const [state, formAction, pending] = useActionState<ActionResult, FormData>(inviteUser, null);

  return (
    <div className="space-y-2">
      <form
        action={formAction}
        className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required placeholder="name@example.com" />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="role">Role</Label>
          <select
            id="role"
            name="role"
            required
            defaultValue=""
            className="h-9 w-full rounded-md border bg-transparent px-3 text-sm sm:w-52"
          >
            <option value="" disabled>
              Choose a role
            </option>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>
        </div>

        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add invite"}
        </Button>
      </form>

      {state?.ok === true && <p className="text-sm text-muted-foreground">{state.message}</p>}
      {state?.ok === false && <p className="text-sm text-destructive">{state.error}</p>}
    </div>
  );
}