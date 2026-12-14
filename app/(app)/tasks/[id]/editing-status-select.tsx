// app/(app)/tasks/[id]/editing-status-select.tsx
"use client";

import { useOptimistic, useState, useTransition } from "react";
import { updateEditingStatus } from "../actions";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Notice } from "@/components/ui/notice";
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
    <div className="space-y-2">
      <Label htmlFor="editingStatus">Editing status</Label>
      <Select
        id="editingStatus"
        value={shown}
        disabled={pending}
        onChange={(event) => handleChange(event.target.value as EditingStatus)}
      >
        {EDITING_STATUSES.map((option) => (
          <option key={option} value={option}>{EDITING_STATUS_LABELS[option]}</option>
        ))}
      </Select>
      {pending && <p role="status" className="text-xs font-medium">Saving…</p>}
      {error && (
        <Notice tone="error" size="sm">{error}</Notice>
      )}
    </div>
  );
}