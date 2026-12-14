// app/(app)/tasks/[id]/editing-status-select.tsx
"use client";

import { useOptimistic, useState, useTransition } from "react";
import { updateEditingStatus } from "../actions";
import {
  EDITING_STATUSES,
  EDITING_STATUS_LABELS,
  type EditingStatus,
} from "@/lib/tasks/constants";

export function EditingStatusSelect({ taskId, status }: { taskId: string; status: EditingStatus }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Show the new choice at once; it falls back to the saved value if the save fails.
  const [shown, setShown] = useOptimistic(status);

  function handleChange(next: EditingStatus) {
    setError(null);
    startTransition(async () => {
      setShown(next);
      const result = await updateEditingStatus(taskId, next);
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <div className="space-y-1">
      <label htmlFor="editingStatus" className="text-sm font-medium">Editing status</label>
      <select
        id="editingStatus"
        value={shown}
        disabled={pending}
        onChange={(event) => handleChange(event.target.value as EditingStatus)}
        className="h-9 w-full rounded-md border bg-transparent px-3 text-sm sm:w-64"
      >
        {EDITING_STATUSES.map((option) => (
          <option key={option} value={option}>{EDITING_STATUS_LABELS[option]}</option>
        ))}
      </select>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}