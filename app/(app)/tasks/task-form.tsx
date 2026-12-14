// app/(app)/tasks/task-form.tsx
"use client";

import { useActionState } from "react";
import { createTask, updateTask, type FormResult } from "./actions";
import type { PeopleForJobs, Person } from "@/lib/tasks/data";
import {
  CONTENT_TYPES,
  CONTENT_TYPE_LABELS,
  PRIORITIES,
  PRIORITY_LABELS,
  type Task,
} from "@/lib/tasks/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Notice } from "@/components/ui/notice";

type Props = { people: PeopleForJobs; task?: Task };

export function TaskForm({ people, task }: Props) {
  // Editing: attach the task's ID. Creating: use createTask as it is.
  const action = task ? updateTask.bind(null, task.id) : createTask;
  const [state, formAction, pending] = useActionState<FormResult, FormData>(action, null);

  return (
    // Container queries: the columns follow the form's own width, so it works both
    // full-page (New task) and in the narrow side panel (task page).
    <form
      action={formAction}
      aria-labelledby="task-form-heading"
      className="@container space-y-5 rounded-md brutal-border brutal-shadow bg-card p-4 sm:p-5"
    >
      <h2 id="task-form-heading" className="text-xl">{task ? "Details" : "Task details"}</h2>
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" required minLength={3} defaultValue={task?.title} />
      </div>

      <div className="grid gap-4 @md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="contentType">Content type</Label>
          <Select id="contentType" name="contentType" required defaultValue={task?.contentType ?? ""}>
            <option value="" disabled>Choose a type</option>
            {CONTENT_TYPES.map((type) => (
              <option key={type} value={type}>{CONTENT_TYPE_LABELS[type]}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="priority">Priority</Label>
          <Select id="priority" name="priority" required defaultValue={task?.priority ?? "medium"}>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>{PRIORITY_LABELS[priority]}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid gap-4 @md:grid-cols-2 @2xl:grid-cols-3">
        <PersonSelect name="scriptWriterId" label="Script writer" options={people.scriptWriter} value={task?.scriptWriterId} />
        <PersonSelect name="editorId" label="Editor" options={people.editor} value={task?.editorId} />
        <PersonSelect name="publisherId" label="Publisher" options={people.publisher} value={task?.publisherId} />
      </div>

      <div className="grid gap-4 @md:grid-cols-2 @2xl:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="assignedDate">Assigned date</Label>
          <Input id="assignedDate" name="assignedDate" type="date" required defaultValue={task?.assignedDate} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dueDate">Due date</Label>
          <Input id="dueDate" name="dueDate" type="date" required defaultValue={task?.dueDate} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="shootDate">Shoot date (optional)</Label>
          <Input id="shootDate" name="shootDate" type="date" defaultValue={task?.shootDate ?? ""} />
        </div>
      </div>

      <div className="flex flex-col gap-3 @md:flex-row @md:items-center">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : task ? "Save changes" : "Create task"}
        </Button>
        <div aria-live="polite">
          {state?.ok === true && (
            <Notice tone="success">{state.message}</Notice>
          )}
          {state?.ok === false && (
            <Notice tone="error">{state.error}</Notice>
          )}
        </div>
      </div>
    </form>
  );
}

/** A dropdown of people for one job, with a "Not assigned" choice. */
function PersonSelect(props: { name: string; label: string; options: Person[]; value?: string | null }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={props.name}>{props.label}</Label>
      <Select id={props.name} name={props.name} defaultValue={props.value ?? ""}>
        <option value="">Not assigned</option>
        {props.options.map((person) => (
          <option key={person.uid} value={person.uid}>{person.name}</option>
        ))}
      </Select>
    </div>
  );
}