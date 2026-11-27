import { Badge } from './Badge.jsx';

const STATUS_MAP = {
  Pending: 'warning',
  Assigned: 'info',
  'In Progress': 'info',
  Resolved: 'success',
  Closed: 'neutral',
  Critical: 'danger',
  Urgent: 'danger',
  High: 'danger',
  Medium: 'warning',
  Low: 'neutral',
};

export function StatusBadge({ value, className = '' }) {
  const variant = STATUS_MAP[value] || 'neutral';
  return (
    <Badge variant={variant} className={className}>
      {value}
    </Badge>
  );
}
