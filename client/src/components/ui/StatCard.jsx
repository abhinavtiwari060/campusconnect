import { Card, CardContent } from './Card.jsx';

const ACCENT_CLASSES = {
  orange: 'border-l-2 border-l-orange-500',
  amber: 'border-l-2 border-l-amber-500',
  emerald: 'border-l-2 border-l-emerald-500',
  red: 'border-l-2 border-l-red-500',
  neutral: '',
};

export function StatCard({ label, value, subtitle, tone = 'neutral' }) {
  const accent =
    tone === 'navy' || tone === 'blue' || tone === 'orange'
      ? ACCENT_CLASSES.orange
      : ACCENT_CLASSES[tone] || '';

  return (
    <Card className={accent}>
      <CardContent className="space-y-1 px-4 py-3.5">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="text-xl font-semibold tracking-tight text-slate-900">{value}</p>
        {subtitle && <p className="text-[11px] text-slate-400">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}
