// lib/tasks/constants.ts
import type { TaskFiles } from "./files";
import type { Role } from "@/lib/auth/roles";

export const CONTENT_TYPES = [
  "youtube_video",
  "short_form",
  "yt_short",
  "ad_video",
  "brand_collab",
  "thumbnail",
] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];
export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  youtube_video: "YouTube video",
  short_form: "Short form",
  yt_short: "YouTube Short",
  ad_video: "Ad video",
  brand_collab: "Brand collab",
  thumbnail: "Thumbnail",
};

export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

// The 9 stages, in order. Feature 4 adds moving between them.
export const STAGES = [
  "script",
  "script_review",
  "script_redo",
  "shoot_pending",
  "editing_pending",
  "review_pending",
  "review_done",
  "scheduled",
  "released",
] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABELS: Record<Stage, string> = {
  script: "Script",
  script_review: "Script review",
  script_redo: "Script redo",
  shoot_pending: "Shoot pending",
  editing_pending: "Editing pending",
  review_pending: "Review pending",
  review_done: "Review done",
  scheduled: "Scheduled",
  released: "Released",
};

export const EDITING_STATUSES = [
  "begin",
  "rough_cut",
  "in_progress",
  "waiting_for_review",
  "finished",
] as const;
export type EditingStatus = (typeof EDITING_STATUSES)[number];
export const EDITING_STATUS_LABELS: Record<EditingStatus, string> = {
  begin: "Begin",
  rough_cut: "Rough cut",
  in_progress: "In progress",
  waiting_for_review: "Waiting for review",
  finished: "Finished",
};

// Which roles can do each job on a task.
export const JOB_ROLES = {
  scriptWriter: ["script_writer"],
  editor: ["long_form_editor", "short_form_editor"],
  publisher: ["reels_scheduler", "youtube_strategist", "instagram_strategist"],
} satisfies Record<string, Role[]>;

/** True when value is one of the items in list. Used to check form input on the server. */
export function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

/** The shape of a task once it's read from Firestore. */
export type Task = {
  id: string;
  title: string;
  contentType: ContentType;
  priority: Priority;
  stage: Stage;
  editingStatus: EditingStatus;
  scriptWriterId: string | null;
  editorId: string | null;
  publisherId: string | null;
  assignedDate: string; // "YYYY-MM-DD"
  dueDate: string; // "YYYY-MM-DD"
  shootDate: string | null; // "YYYY-MM-DD" or empty
  files: TaskFiles; // Drive links, by slot
};