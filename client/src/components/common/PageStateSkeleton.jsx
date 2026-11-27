export function PageStateSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-20 rounded-lg border border-slate-200 bg-white p-4"
          >
            <div className="h-2.5 w-20 rounded bg-slate-200" />
            <div className="mt-3 h-5 w-12 rounded bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="h-56 rounded-lg border border-slate-200 bg-white p-5">
        <div className="h-3.5 w-36 rounded bg-slate-200" />
        <div className="mt-4 space-y-2.5">
          <div className="h-9 rounded-lg bg-slate-100" />
          <div className="h-9 rounded-lg bg-slate-100" />
          <div className="h-9 rounded-lg bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
