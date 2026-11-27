export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white px-6 py-10 text-center">
      <h3 className="text-[15px] font-semibold text-slate-900">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-[13px] text-slate-500">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
