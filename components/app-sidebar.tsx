// components/app-sidebar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Inbox,
  ListChecks,
  SquareKanban,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { SignOutButton } from "@/components/sign-out-button";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
};

const NAV: NavItem[] = [
  { href: "/my", label: "My work", icon: Inbox },
  { href: "/board", label: "Board", icon: SquareKanban },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/tasks", label: "Tasks", icon: ListChecks },
  { href: "/admin", label: "Team", icon: Users, adminOnly: true },
];

type AppSidebarProps = {
  name: string;
  roleLabel: string;
  isAdmin: boolean;
};

export function AppSidebar({ name, roleLabel, isAdmin }: AppSidebarProps) {
  const pathname = usePathname();
  // Hide Team from everyone who isn't an admin.
  const items = NAV.filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside className="sticky top-0 flex h-screen w-58 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <Link href="/my" className="flex h-12 items-center px-4 font-semibold">
        Hayan CMS
      </Link>

      <nav className="flex flex-1 flex-col gap-0.5 px-2">
        {items.map(({ href, label, icon: Icon }) => {
          // "/tasks/abc" still highlights "Tasks".
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-8 items-center gap-2 rounded-md px-2",
                active
                  ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground",
              )}
            >
              <Icon className="size-4" strokeWidth={1.5} aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <p className="truncate font-medium">{name}</p>
        <p className="mb-2 truncate text-xs text-muted-foreground">{roleLabel}</p>
        <SignOutButton />
      </div>
    </aside>
  );
}
