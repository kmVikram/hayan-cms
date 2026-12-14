// app/(app)/layout.tsx
import { requireUser } from "@/lib/auth/session";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { AppSidebar } from "@/components/app-sidebar";

export const instant = false;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <a
        href="#main"
        className="sr-only z-50 rounded-md brutal-border bg-primary px-4 py-2 font-bold focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <AppSidebar
        name={user.name}
        roleLabel={ROLE_LABELS[user.role]}
        isAdmin={user.role === "admin"}
      />
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-4 outline-none sm:p-6 2xl:p-10">
        {children}
      </main>
    </div>
  );
}
