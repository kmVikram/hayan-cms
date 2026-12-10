// lib/auth/roles.ts
export const ROLES = [
  "admin",
  "script_writer",
  "long_form_editor",
  "short_form_editor",
  "reels_scheduler",
  "youtube_strategist",
  "instagram_strategist",
] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  script_writer: "Script writer",
  long_form_editor: "Long-form editor",
  short_form_editor: "Short-form editor",
  reels_scheduler: "Reels scheduler",
  youtube_strategist: "YouTube strategist",
  instagram_strategist: "Instagram strategist",
};

export type AppUser = {
  uid: string;
  email: string;
  name: string;
  photoURL: string | null;
  role: Role;
};