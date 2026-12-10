// app/(app)/tasks/new/page.tsx
import { requireRole } from "@/lib/auth/session";
import { listPeopleForJobs } from "@/lib/tasks/data";
import { TaskForm } from "../task-form";

export const instant = false;

export default async function NewTaskPage() {
  await requireRole("admin");
  const people = await listPeopleForJobs();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">New task</h1>
      <TaskForm people={people} />
    </div>
  );
}