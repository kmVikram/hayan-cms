// app/(app)/tasks/new/page.tsx
import { requireRole } from "@/lib/auth/session";
import { listPeopleForJobs } from "@/lib/tasks/data";
import { TaskForm } from "../task-form";
import { PageHeader } from "@/components/page-header";

export const instant = false;

export default async function NewTaskPage() {
  await requireRole("admin");
  const people = await listPeopleForJobs();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="New task" description="Fill in the basics. You can change anything later." />
      <TaskForm people={people} />
    </div>
  );
}