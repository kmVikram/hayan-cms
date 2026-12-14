// app/(app)/calendar/page.tsx
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listMyTasks } from "@/lib/tasks/data";
import { STAGES } from "@/lib/tasks/constants";
import { monthGrid, monthLabel, shiftMonth, todayInIndia } from "@/lib/tasks/dates";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";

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
  // Phones get an agenda: only this month's days that have something on them.
  const agendaDays = days.filter((date) => date.startsWith(month) && eventsByDate.has(date));

  return (
    <div className="space-y-6">
      <PageHeader
        title={monthLabel(month)}
        actions={
          <nav aria-label="Month" className="flex gap-2">
            <Link href={`/calendar?month=${shiftMonth(month, -1)}`} className={buttonVariants({ variant: "outline" })}>
              <ChevronLeft aria-hidden strokeWidth={2.5} />
              <span className="sr-only sm:not-sr-only">Previous</span>
            </Link>
            <Link href="/calendar" className={buttonVariants({ variant: "outline" })}>Today</Link>
            <Link href={`/calendar?month=${shiftMonth(month, 1)}`} className={buttonVariants({ variant: "outline" })}>
              <span className="sr-only sm:not-sr-only">Next</span>
              <ChevronRight aria-hidden strokeWidth={2.5} />
            </Link>
          </nav>
        }
      />

      <Legend />

      {/* Tablets and up: the month grid. */}
      <div className="hidden grid-cols-7 overflow-hidden rounded-md brutal-border brutal-shadow bg-card text-sm md:grid">
        {WEEKDAYS.map((day) => (
          <div key={day} className="border-r-2 border-b-2 border-border bg-muted px-2 py-2 text-xs font-bold uppercase last:border-r-0">
            {day}
          </div>
        ))}

        {days.map((date, index) => {
          const inMonth = date.startsWith(month);
          const isToday = date === today;
          const events = eventsByDate.get(date) ?? [];
          return (
            <div
              key={date}
              aria-label={isToday ? "Today" : undefined}
              className={`min-h-28 space-y-1 border-border p-1.5 2xl:min-h-36 ${
                (index + 1) % 7 === 0 ? "" : "border-r-2"
              } ${index < days.length - 7 ? "border-b-2" : ""} ${
                isToday ? "bg-primary" : inMonth ? "" : "bg-muted text-muted-foreground"
              }`}
            >
              <p className={`text-xs ${isToday ? "font-bold" : "font-medium"}`}>
                {Number(date.slice(8))}
                {isToday && <span className="ml-1">· Today</span>}
              </p>
              {events.map((event) => (
                <EventLink key={`${event.kind}-${event.taskId}`} event={event} />
              ))}
            </div>
          );
        })}
      </div>

      {/* Phones: an agenda list. */}
      <div className="space-y-4 md:hidden">
        {agendaDays.length === 0 ? (
          <EmptyState>Nothing due or shooting this month.</EmptyState>
        ) : (
          agendaDays.map((date) => (
            <section
              key={date}
              aria-label={dayLabel(date)}
              className={`space-y-2 rounded-md brutal-border brutal-shadow-sm p-3 ${date === today ? "bg-primary" : "bg-card"}`}
            >
              <h2 className="text-base">
                {dayLabel(date)}
                {date === today && " · Today"}
              </h2>
              {(eventsByDate.get(date) ?? []).map((event) => (
                <EventLink key={`${event.kind}-${event.taskId}`} event={event} />
              ))}
            </section>
          ))
        )}
      </div>
    </div>
  );
}

/** "Mon 14 Dec" from "2026-12-14". */
function dayLabel(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** One due date or shoot. The text says which, so it never relies on color. */
function EventLink({ event }: { event: CalendarEvent }) {
  return (
    <Link
      href={`/tasks/${event.taskId}`}
      title={event.title}
      className={`block truncate rounded-sm border-2 px-1.5 py-1 text-xs font-medium hover:underline pointer-coarse:py-2 ${
        event.kind === "due" ? "border-border bg-(--stage-script-review)" : "border-dashed border-border bg-(--stage-shoot-pending)"
      } ${event.done ? "line-through opacity-70" : ""}`}
    >
      <span className="font-bold">{event.kind === "due" ? "Due:" : "Shoot:"}</span> {event.title}
      {event.done && <span className="sr-only"> (done)</span>}
    </Link>
  );
}

function Legend() {
  return (
    <ul aria-label="Legend" className="flex flex-wrap gap-2 text-xs">
      <li className="rounded-sm border-2 border-border bg-(--stage-script-review) px-2 py-0.5 font-bold">Due date</li>
      <li className="rounded-sm border-2 border-dashed border-border bg-(--stage-shoot-pending) px-2 py-0.5 font-bold">Shoot</li>
      <li className="rounded-sm border-2 border-border bg-card px-2 py-0.5 font-bold line-through">Done</li>
    </ul>
  );
}
