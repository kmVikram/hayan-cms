// lib/auth/constants.ts
// "__session" is the only cookie name Firebase Hosting forwards, so we use it from day one.
export const SESSION_COOKIE = "__session";

// 5 days. Firebase allows anywhere from 5 minutes to 2 weeks.
export const SESSION_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000;

// A device that already passed the emailed code skips it for 30 days (Google sign-in only).
export const DEVICE_COOKIE = "hayan_device";
export const DEVICE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

// The emailed sign-in code.
export const CODE_LENGTH = 6;
export const CODE_MAX_AGE_MS = 10 * 60 * 1000;
export const CODE_MAX_TRIES = 5;
export const CODE_RESEND_SECONDS = 60;
export const CODE_MAX_SENDS_PER_HOUR = 5;
