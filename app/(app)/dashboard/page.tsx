// app/(app)/dashboard/page.tsx
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";

export const instant = false;

// Sign-in lands here; this sends each person to their home page.
export default async function DashboardPage() {
  const user = await requireUser();
  redirect(user.role === "admin" ? "/board" : "/my");
}
