// lib/tasks/files.ts
import type { AppUser } from "@/lib/auth/roles";
import type { Task } from "./constants";
import { isActor, type Actor } from "./workflow";

export const FILE_SLOTS = ["script", "raw", "roughCut", "final"] as const;
export type FileSlot = (typeof FILE_SLOTS)[number];

export const FILE_SLOT_LABELS: Record<FileSlot, string> = {
  script: "Script",
  raw: "Raw footage",
  roughCut: "Rough cut",
  final: "Final cut",
};

/** Who adds each file. The admin can always add any of them too. */
export const FILE_SLOT_OWNER: Record<FileSlot, Actor> = {
  script: "scriptWriter",
  raw: "admin",
  roughCut: "editor",
  final: "editor",
};

/** One saved link: the URL, who added it, and on which day. */
export type FileLink = { url: string; byName: string; addedOn: string };
export type TaskFiles = Partial<Record<FileSlot, FileLink>>;

type People = Pick<Task, "scriptWriterId" | "editorId" | "publisherId">;

/** May this user add or remove the link in this slot? */
export function canSetFile(slot: FileSlot, task: People, user: AppUser): boolean {
  return isActor(FILE_SLOT_OWNER[slot], task, user);
}

/** True only for https links on Google Drive or Google Docs. */
export function isDriveUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (url.hostname === "drive.google.com" || url.hostname === "docs.google.com")
    );
  } catch {
    return false; // not a URL at all
  }
}
