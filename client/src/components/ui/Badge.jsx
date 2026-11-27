const BADGE_VARIANTS = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  info: 'bg-orange-50 text-orange-700 border-orange-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
};

export function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral} ${className}`}
    >
      {children}
    </span>
  );
}
