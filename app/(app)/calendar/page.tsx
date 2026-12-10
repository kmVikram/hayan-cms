// app/(app)/calendar/page.tsx
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listMyTasks } from "@/lib/tasks/data";
import { STAGES } from "@/lib/tasks/constants";
import { monthGrid, monthLabel, shiftMonth, todayInIndia } from "@/lib/tasks/dates";

export const instant = false;

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/; // "2026-12", months 01 to 12 only

type CalendarEvent = { taskId: string; title: string; kind: "due" | "shoot"; done: boolean };

type Props = { searchParams: Promise<{ month?: string }> };

export default async function CalendarPage({ searchParams }: Props) {
  await requireUser();
  const { month: requested } = await searchParams;
  const today = todayInIndia(); // safe: after requireUser()
  const month = requested && MONTH_PATTERN.test(requested) ? requested : today.slice(0, 7);

  const tasks = await listMyTasks();
  const afterShoot = STAGES.indexOf("shoot_pending");

  // date -> that day's events
  const eventsByDate = new Map<string, CalendarEvent[]>();
  function add(date: string, event: CalendarEvent) {
    eventsByDate.set(date, [...(eventsByDate.get(date) ?? []), event]);
  }
  for (const task of tasks) {
    add(task.dueDate, {
      taskId: task.id,
      title: task.title,
      kind: "due",
      done: task.stage === "released",
    });
    if (task.shootDate) {
      add(task.shootDate, {
        taskId: task.id,
        title: task.title,
        kind: "shoot",
        done: STAGES.indexOf(task.stage) > afterShoot, // past the shoot stage
      });
    }
  }

  const days = monthGrid(month);
  const linkClass = "rounded-md border px-3 py-1.5 text-sm hover:bg-muted";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{monthLabel(month)}</h1>
        <div className="flex gap-2">
          <Link href={`/calendar?month=${shiftMonth(month, -1)}`} className={linkClass}>← Previous</Link>
          <Link href="/calendar" className={linkClass}>Today</Link>
          <Link href={`/calendar?month=${shiftMonth(month, 1)}`} className={linkClass}>Next →</Link>
        </div>
      </div>

      <div className="grid grid-cols-7 overflow-hidden rounded-lg border text-sm">
        {WEEKDAYS.map((day) => (
          <div key={day} className="border-b bg-muted/50 px-2 py-1.5 text-xs font-medium text-muted-foreground">
            {day}
          </div>
        ))}

        {days.map((date) => {
          const inMonth = date.startsWith(month);
          const isToday = date === today;
          const events = eventsByDate.get(date) ?? [];
          return (
            <div
              key={date}
              className={`min-h-28 space-y-1 border-b border-r p-1.5 ${inMonth ? "" : "bg-muted/30 text-muted-foreground"}`}
            >
              <p className={`text-xs ${isToday ? "inline-block rounded-full border border-foreground px-1.5 font-semibold" : ""}`}>
                {Number(date.slice(8))}
              </p>
              {events.map((event) => (
                <Link
                  key={`${event.kind}-${event.taskId}`}
                  href={`/tasks/${event.taskId}`}
                  className={`block truncate rounded px-1.5 py-0.5 text-xs hover:underline ${
                    event.kind === "due" ? "bg-primary/10" : "border border-dashed"
                  } ${event.done ? "text-muted-foreground line-through" : ""}`}
                  title={event.title}
                >
                  {event.kind === "due" ? "Due: " : "Shoot: "}
                  {event.title}
                </Link>
              ))}
            </div>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground">
        Filled labels are due dates; dashed labels are shoots. Crossed out means done.
      </p>
    </div>
  );
}
