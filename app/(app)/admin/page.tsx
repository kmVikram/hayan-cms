// app/(app)/admin/page.tsx
import { requireRole } from "@/lib/auth/session";
import { listMembers, listPendingInvites } from "@/lib/admin/data";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { InviteForm } from "./invite-form";
import { RevokeInviteButton } from "./revoke-invite-button";
import { MemberActions } from "./member-actions";

export const instant = false;

export default async function TeamPage() {
  const me = await requireRole("admin");
  const [members, invites] = await Promise.all([listMembers(), listPendingInvites()]);

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      {/* 1. Invite */}
      <section className="space-y-3">
        <h1 className="text-2xl font-semibold">Team</h1>
        <p className="text-sm text-muted-foreground">
          Invite people, then tell them to sign in to the CMS with that email.
        </p>
        <InviteForm />
      </section>

      {/* 2. Pending invites */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Pending invites ({invites.length})</h2>
        {invites.length === 0 ? (
          <p className="text-sm text-muted-foreground">No pending invites.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {invites.map((invite) => (
              <li key={invite.email} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{invite.email}</p>
                  <p className="text-muted-foreground">{ROLE_LABELS[invite.role]}</p>
                </div>
                <RevokeInviteButton email={invite.email} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 3. Members */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Members ({members.length})</h2>
        <ul className="divide-y rounded-lg border">
          {members.map((member) => (
            <li key={member.uid} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {member.name}
                  {member.uid === me.uid && <span className="text-muted-foreground"> (you)</span>}
                  {member.disabled && <span className="text-destructive"> · Disabled</span>}
                </p>
                <p className="truncate text-muted-foreground">{member.email}</p>
              </div>

              {member.uid === me.uid ? (
                <span className="text-muted-foreground">{ROLE_LABELS[member.role]}</span>
              ) : (
                <MemberActions uid={member.uid} role={member.role} disabled={member.disabled} />
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}