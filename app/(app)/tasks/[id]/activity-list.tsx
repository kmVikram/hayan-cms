// app/(app)/tasks/[id]/activity-list.tsx
import type { ActivityItem } from "@/lib/tasks/activity";

export function ActivityList({ items }: { items: ActivityItem[] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Activity</h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing recorded yet.</p>
      ) : (
        <ol className="space-y-4 border-l pl-5">
          {items.map((item) => (
            <li key={item.id} className="relative text-sm">
              {/* the dot on the timeline line */}
              <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-foreground" />
              <p>
                <span className="font-medium">{item.who}</span> {item.text}
              </p>
              <p className="text-xs text-muted-foreground">{item.when}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
