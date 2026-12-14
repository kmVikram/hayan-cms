// app/login/page.tsx
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { LoginForm } from "./login-form";

export const instant = false;

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-4 sm:p-6">
      <p className="inline-flex items-center gap-3 text-3xl font-bold tracking-tight">
        <span className="grid size-12 place-items-center rounded-md brutal-border brutal-shadow bg-primary">H</span>
        Hayan CMS
      </p>
      <LoginForm />
    </main>
  );
}