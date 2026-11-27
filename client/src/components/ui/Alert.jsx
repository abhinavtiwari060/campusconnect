import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

const ALERT_STYLES = {
  info: {
    container: 'border-orange-200 bg-orange-50/70 text-slate-800',
    iconClass: 'text-orange-600',
    icon: Info,
  },
  success: {
    container: 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
    iconClass: 'text-emerald-600',
    icon: CheckCircle2,
  },
  warning: {
    container: 'border-amber-200 bg-amber-50/70 text-amber-950',
    iconClass: 'text-amber-600',
    icon: AlertTriangle,
  },
  error: {
    container: 'border-red-200 bg-red-50/70 text-red-950',
    iconClass: 'text-red-600',
    icon: AlertCircle,
  },
};

export function Alert({ variant = 'info', title, children, className = '' }) {
  const style = ALERT_STYLES[variant] || ALERT_STYLES.info;
  const Icon = style.icon;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-[13px] ${style.container} ${className}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconClass}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={title ? 'mt-0.5 text-xs opacity-90' : ''}>{children}</div>}
      </div>
    </div>
  );
}
