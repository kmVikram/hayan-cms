// app/(app)/tasks/[id]/file-slots.tsx
"use client";

import { useState, useTransition } from "react";
import { removeFileLink, setFileLink, type FormResult } from "../actions";
import type { FileLink } from "@/lib/tasks/files";
import { ExternalLink } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";

type Slot = {
  slot: string;
  label: string;
  ownerLabel: string; // who adds it, e.g. "Editor"
  link: FileLink | null;
  canEdit: boolean;
};

export function FileSlots({ taskId, slots }: { taskId: string; slots: Slot[] }) {
  return (
    <section aria-labelledby="files-heading" className="space-y-3">
      <h2 id="files-heading" className="text-xl">Files</h2>
      <ul className="divide-y-2 divide-border overflow-hidden rounded-md brutal-border brutal-shadow bg-card">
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
    <li className="space-y-3 px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold">{label}</p>
          {link ? (
            <p className="text-xs text-muted-foreground">
              Added by {link.byName} on {link.addedOn}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">Not added yet · {ownerLabel} adds this</p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {link && (
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: "sm" })}
            >
              Open
              <ExternalLink aria-hidden strokeWidth={2.5} />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
          {link && canEdit && !editing && (
            <>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => setEditing(true)}>
                Replace
              </Button>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => {
                  if (window.confirm(`Remove the ${label.toLowerCase()} link?`)) {
                    run(() => removeFileLink(taskId, slot));
                  }
                }}>
                Remove
              </Button>
            </>
          )}
        </div>
      </div>

      {showInput && (
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => setFileLink(taskId, slot, url));
          }}
        >
          <Input
            type="url"
            aria-label={`${label} link`}
            aria-invalid={error ? true : undefined}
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

      {error && (
        <Notice tone="error" size="sm">{error}</Notice>
      )}
    </li>
  );
}
