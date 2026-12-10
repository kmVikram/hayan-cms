// app/(app)/layout.tsx
import { requireUser } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { AppSidebar } from "@/components/app-sidebar";

export const instant = false;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="flex min-h-screen">
      <AppSidebar
        name={user.name}
        roleLabel={ROLE_LABELS[user.role]}
        isAdmin={user.role === "admin"}
      />
      <main className="min-w-0 flex-1 p-6">{children}</main>
    </div>
  );
}
