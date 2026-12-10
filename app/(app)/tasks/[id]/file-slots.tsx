// app/(app)/tasks/[id]/file-slots.tsx
"use client";

import { useState, useTransition } from "react";
import { removeFileLink, setFileLink, type FormResult } from "../actions";
import type { FileLink } from "@/lib/tasks/files";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Slot = {
  slot: string;
  label: string;
  ownerLabel: string; // who adds it, e.g. "Editor"
  link: FileLink | null;
  canEdit: boolean;
};

export function FileSlots({ taskId, slots }: { taskId: string; slots: Slot[] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Files</h2>
      <ul className="divide-y rounded-lg border">
        {slots.map((slot) => (
          <SlotRow key={slot.slot} taskId={taskId} {...slot} />
        ))}
      </ul>
    </section>
  );
}

function SlotRow({ taskId, slot, label, ownerLabel, link, canEdit }: Slot & { taskId: string }) {
  const [url, setUrl] = useState("");
  const [editing, setEditing] = useState(false); // true while replacing an existing link
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<FormResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result && !result.ok) {
        setError(result.error);
      } else {
        setUrl("");
        setEditing(false);
      }
    });
  }

  const showInput = canEdit && (!link || editing);

  return (
    <li className="space-y-2 px-4 py-3 text-sm">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-medium">{label}</p>
          {link ? (
            <p className="text-xs text-muted-foreground">
              Added by {link.byName} on {link.addedOn}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">Not added yet · {ownerLabel} adds this</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {link && (
            <a href={link.url} target="_blank" rel="noopener noreferrer" className="underline">
              Open
            </a>
          )}
          {link && canEdit && !editing && (
            <>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => setEditing(true)}>
                Replace
              </Button>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => removeFileLink(taskId, slot))}>
                Remove
              </Button>
            </>
          )}
        </div>
      </div>

      {showInput && (
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => setFileLink(taskId, slot, url));
          }}
        >
          <Input
            type="url"
            required
            placeholder="https://drive.google.com/..."
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
          {editing && (
            <Button type="button" size="sm" variant="outline" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          )}
        </form>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}
    </li>
  );
}
