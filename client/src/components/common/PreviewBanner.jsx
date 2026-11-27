export function PreviewBanner({ context = 'Preview Mode' }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-200 bg-orange-50/70 px-3.5 py-2 text-xs text-slate-800">
      <span>
        <strong className="font-semibold text-orange-700">{context}:</strong> Displaying
        sample preview data.
      </span>
    </div>
  );
}
