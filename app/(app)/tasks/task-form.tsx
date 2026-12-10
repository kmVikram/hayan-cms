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

const selectClass = "h-9 w-full rounded-md border bg-transparent px-3 text-sm";

type Props = { people: PeopleForJobs; task?: Task };

export function TaskForm({ people, task }: Props) {
  // Editing: attach the task's ID. Creating: use createTask as it is.
  const action = task ? updateTask.bind(null, task.id) : createTask;
  const [state, formAction, pending] = useActionState<FormResult, FormData>(action, null);

  return (
    <form action={formAction} className="space-y-6">
      <div className="space-y-1.5">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" required minLength={3} defaultValue={task?.title} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contentType">Content type</Label>
          <select id="contentType" name="contentType" required defaultValue={task?.contentType ?? ""} className={selectClass}>
            <option value="" disabled>Choose a type</option>
            {CONTENT_TYPES.map((type) => (
              <option key={type} value={type}>{CONTENT_TYPE_LABELS[type]}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="priority">Priority</Label>
          <select id="priority" name="priority" required defaultValue={task?.priority ?? "medium"} className={selectClass}>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>{PRIORITY_LABELS[priority]}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <PersonSelect name="scriptWriterId" label="Script writer" options={people.scriptWriter} value={task?.scriptWriterId} />
        <PersonSelect name="editorId" label="Editor" options={people.editor} value={task?.editorId} />
        <PersonSelect name="publisherId" label="Publisher" options={people.publisher} value={task?.publisherId} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="assignedDate">Assigned date</Label>
          <Input id="assignedDate" name="assignedDate" type="date" required defaultValue={task?.assignedDate} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dueDate">Due date</Label>
          <Input id="dueDate" name="dueDate" type="date" required defaultValue={task?.dueDate} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="shootDate">Shoot date (optional)</Label>
          <Input id="shootDate" name="shootDate" type="date" defaultValue={task?.shootDate ?? ""} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : task ? "Save changes" : "Create task"}
        </Button>
        {state?.ok === true && <p className="text-sm text-muted-foreground">{state.message}</p>}
        {state?.ok === false && <p className="text-sm text-destructive">{state.error}</p>}
      </div>
    </form>
  );
}

/** A dropdown of people for one job, with a "Not assigned" choice. */
function PersonSelect(props: { name: string; label: string; options: Person[]; value?: string | null }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={props.name}>{props.label}</Label>
      <select id={props.name} name={props.name} defaultValue={props.value ?? ""} className={selectClass}>
        <option value="">Not assigned</option>
        {props.options.map((person) => (
          <option key={person.uid} value={person.uid}>{person.name}</option>
        ))}
      </select>
    </div>
  );
}