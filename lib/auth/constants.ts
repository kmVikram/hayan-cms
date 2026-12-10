// lib/auth/constants.ts
// "__session" is the only cookie name Firebase Hosting forwards, so we use it from day one.
export const SESSION_COOKIE = "__session";

// 5 days. Firebase allows anywhere from 5 minutes to 2 weeks.
export const SESSION_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000;