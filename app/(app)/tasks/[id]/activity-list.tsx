// app/(app)/tasks/[id]/activity-list.tsx
import type { ActivityItem } from "@/lib/tasks/activity";

export function ActivityList({ items }: { items: ActivityItem[] }) {
  return (
    <section aria-labelledby="activity-heading" className="space-y-4 rounded-md brutal-border brutal-shadow bg-card p-4 sm:p-5">
      <h2 id="activity-heading" className="text-xl">Activity</h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing recorded yet.</p>
      ) : (
        <ol className="space-y-4 border-l-2 border-border pl-5">
          {items.map((item) => (
            <li key={item.id} className="relative text-sm">
              {/* the square marker on the timeline line */}
              <span aria-hidden className="absolute top-1 -left-[27px] size-3 border-2 border-border bg-primary" />
              <p>
                <span className="font-bold">{item.who}</span> {item.text}
              </p>
              <p className="text-xs text-muted-foreground">{item.when}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
