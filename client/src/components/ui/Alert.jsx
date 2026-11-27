import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

const ALERT_STYLES = {
  info: {
    container: 'border-blue-200 bg-blue-50/80 text-blue-900',
    icon: Info,
  },
  success: {
    container: 'border-emerald-200 bg-emerald-50/80 text-emerald-900',
    icon: CheckCircle2,
  },
  warning: {
    container: 'border-amber-200 bg-amber-50/80 text-amber-900',
    icon: AlertTriangle,
  },
  error: {
    container: 'border-red-200 bg-red-50/80 text-red-900',
    icon: AlertCircle,
  },
};

export function Alert({ variant = 'info', title, children, className = '' }) {
  const style = ALERT_STYLES[variant] || ALERT_STYLES.info;
  const Icon = style.icon;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${style.container} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5 opacity-90' : ''}>{children}</div>}
      </div>
    </div>
  );
}
