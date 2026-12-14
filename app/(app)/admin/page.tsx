// app/(app)/admin/page.tsx
import { requireRole } from "@/lib/auth/session";
import { listMembers, listPendingInvites } from "@/lib/admin/data";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { InviteForm } from "./invite-form";
import { RevokeInviteButton } from "./revoke-invite-button";
import { MemberActions } from "./member-actions";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";

export const instant = false;

export default async function TeamPage() {
  const me = await requireRole("admin");
  const [members, invites] = await Promise.all([listMembers(), listPendingInvites()]);

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      {/* 1. Invite */}
      <section className="space-y-4">
        <PageHeader
          title="Team"
          description="Invite people, then tell them to sign in to the CMS with that email."
        />
        <InviteForm />
      </section>

      {/* 2. Pending invites */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl">
          Pending invites <Badge aria-label={`${invites.length} invites`}>{invites.length}</Badge>
        </h2>
        {invites.length === 0 ? (
          <EmptyState>No pending invites.</EmptyState>
        ) : (
          <ul className="divide-y-2 divide-border overflow-hidden rounded-md brutal-border brutal-shadow bg-card">
            {invites.map((invite) => (
              <li key={invite.email} className="flex flex-col gap-3 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-bold">{invite.email}</p>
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
        <h2 className="flex items-center gap-2 text-xl">
          Members <Badge aria-label={`${members.length} members`}>{members.length}</Badge>
        </h2>
        <ul className="divide-y-2 divide-border overflow-hidden rounded-md brutal-border brutal-shadow bg-card">
          {members.map((member) => (
            <li
              key={member.uid}
              className={`flex flex-col gap-3 px-4 py-3 text-sm md:flex-row md:items-center md:justify-between ${
                member.disabled ? "bg-muted" : ""
              }`}
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-bold">
                  <span className="truncate">{member.name}</span>
                  {member.uid === me.uid && <Badge tone="yellow">You</Badge>}
                  {member.disabled && <Badge tone="red">Disabled</Badge>}
                </p>
                <p className="truncate text-muted-foreground">{member.email}</p>
              </div>

              {member.uid === me.uid ? (
                <Badge>{ROLE_LABELS[member.role]}</Badge>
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