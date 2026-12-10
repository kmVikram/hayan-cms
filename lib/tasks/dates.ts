// lib/tasks/dates.ts
/** Today's date in India as "YYYY-MM-DD", for comparing with due dates. */
export function todayInIndia(): string {
  // The en-CA format happens to write dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

/** Add days to a "YYYY-MM-DD" date. addDays("2026-12-30", 7) gives "2027-01-06". */
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + days)); // JS months start at 0
  return result.toISOString().slice(0, 10); // back to "YYYY-MM-DD"
}

/** Whole days from a moment (in milliseconds) until now. */
export function daysSince(ms: number): number {
  return Math.floor((Date.now() - ms) / (24 * 60 * 60 * 1000));
}

/** Move a "YYYY-MM" month forwards or backwards. shiftMonth("2026-12", 1) gives "2027-01". */
export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(Date.UTC(year, monthNumber - 1 + delta, 1)).toISOString().slice(0, 7);
}

/** "2026-12" becomes "December 2026". */
export function monthLabel(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, monthNumber - 1, 1)),
  );
}

/** Every "YYYY-MM-DD" shown on the month's calendar: whole weeks, Monday first. */
export function monthGrid(month: string): string[] {
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, monthNumber - 1, 1));

  // getUTCDay(): Sunday = 0 ... Saturday = 6. This turns it into Monday = 0 ... Sunday = 6.
  const daysBeforeFirst = (first.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate(); // day 0 of next month = last day of this one
  const cellCount = Math.ceil((daysBeforeFirst + daysInMonth) / 7) * 7; // round up to whole weeks

  return Array.from({ length: cellCount }, (_, index) =>
    new Date(Date.UTC(year, monthNumber - 1, 1 - daysBeforeFirst + index)).toISOString().slice(0, 10),
  );
}
