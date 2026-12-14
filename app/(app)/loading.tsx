// app/(app)/loading.tsx
// Shown inside the sidebar layout the moment you click a link, while the page loads.
// The pulse is switched off for people who ask for reduced motion (globals.css).
export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-6" aria-busy="true">
      <p role="status" className="sr-only">Loading…</p>
      <div className="h-10 w-56 rounded-md brutal-border bg-muted" />
      <div className="space-y-3">
        <div className="h-20 rounded-md brutal-border brutal-shadow-sm bg-card" />
        <div className="h-20 rounded-md brutal-border brutal-shadow-sm bg-card" />
        <div className="h-20 rounded-md brutal-border brutal-shadow-sm bg-card" />
      </div>
    </div>
  );
}
