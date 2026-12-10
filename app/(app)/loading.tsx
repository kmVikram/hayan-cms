// app/(app)/loading.tsx
// Shown inside the sidebar layout the moment you click a link, while the page loads.
export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-7 w-48 rounded-md bg-muted" />
      <div className="space-y-3">
        <div className="h-16 rounded-lg bg-muted" />
        <div className="h-16 rounded-lg bg-muted" />
        <div className="h-16 rounded-lg bg-muted" />
      </div>
    </div>
  );
}
