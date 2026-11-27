import { Loader2 } from 'lucide-react';

export function Spinner({ label = 'Loading...', className = '' }) {
  return (
    <div className={`inline-flex items-center gap-2 text-[13px] text-slate-500 ${className}`}>
      <Loader2 className="h-4 w-4 animate-spin text-orange-500" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
