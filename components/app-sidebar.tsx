// components/app-sidebar.tsx
"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Inbox,
  ListChecks,
  Menu,
  SquareKanban,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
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

function Logo() {
  return (
    <Link
      href="/my"
      className="inline-flex items-center gap-2 text-lg font-bold tracking-tight"
    >
      <span className="grid size-8 place-items-center rounded-md brutal-border brutal-shadow-sm bg-primary text-base">
        H
      </span>
      Hayan CMS
    </Link>
  );
}

function NavLinks({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  // Hide Team from everyone who isn't an admin.
  const items = NAV.filter((item) => !item.adminOnly || isAdmin);

  return (
    <nav aria-label="Main" className="flex flex-col gap-2">
      {items.map(({ href, label, icon: Icon }) => {
        // "/tasks/abc" still highlights "Tasks".
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-11 items-center gap-3 rounded-md border-2 px-3 text-base font-bold",
              active
                ? "border-border bg-primary brutal-shadow-sm"
                : "border-transparent hover:border-border hover:bg-card",
            )}
          >
            <Icon className="size-5" strokeWidth={2.25} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function UserBox({ name, roleLabel }: { name: string; roleLabel: string }) {
  return (
    <div className="space-y-3 rounded-md brutal-border bg-muted p-3">
      <div>
        <p className="truncate font-bold">{name}</p>
        <p className="truncate text-xs text-muted-foreground">{roleLabel}</p>
      </div>
      <SignOutButton />
    </div>
  );
}

/**
 * Sidebar on large screens; a top bar with a menu drawer on phones and tablets.
 * The drawer is a native <dialog>: it traps focus, closes on Esc and gives focus
 * back to the menu button.
 */
export function AppSidebar({ name, roleLabel, isAdmin }: AppSidebarProps) {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);

  // Close the drawer after following a link.
  useEffect(() => {
    drawer.current?.close();
  }, [pathname]);

  return (
    <>
      {/* Phones and tablets */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b-2 border-border bg-card px-4 lg:hidden">
        <Logo />
        <Button
          variant="outline"
          size="icon"
          aria-label="Open menu"
          aria-haspopup="dialog"
          onClick={() => drawer.current?.showModal()}
        >
          <Menu strokeWidth={2.5} aria-hidden />
        </Button>
      </header>

      <dialog
        ref={drawer}
        aria-label="Menu"
        className="m-0 ml-auto h-dvh max-h-none w-[min(20rem,85vw)] max-w-none border-l-2 border-border bg-card p-0 text-foreground backdrop:bg-black/40 lg:hidden"
        onClick={(event) => {
          // A click on the dark backdrop (the dialog itself, not its content) closes it.
          if (event.target === event.currentTarget) drawer.current?.close();
        }}
      >
        <div className="flex h-full flex-col gap-6 p-4">
          <div className="flex items-center justify-between">
            <Logo />
            <Button
              variant="outline"
              size="icon"
              aria-label="Close menu"
              onClick={() => drawer.current?.close()}
            >
              <X strokeWidth={2.5} aria-hidden />
            </Button>
          </div>
          <div className="flex-1">
            <NavLinks isAdmin={isAdmin} />
          </div>
          <UserBox name={name} roleLabel={roleLabel} />
        </div>
      </dialog>

      {/* Laptops, monitors and TVs */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-8 border-r-2 border-border bg-sidebar p-4 text-sidebar-foreground lg:flex 2xl:w-72">
        <Logo />
        <div className="flex-1">
          <NavLinks isAdmin={isAdmin} />
        </div>
        <UserBox name={name} roleLabel={roleLabel} />
      </aside>
    </>
  );
}
