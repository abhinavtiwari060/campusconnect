import { Badge } from '../ui/Badge.jsx';

const CLASSROOM_STATUS_VARIANTS = {
  Available: 'success',
  Occupied: 'warning',
  'Schedule unavailable': 'neutral',
};

export function ClassroomStatusBadge({ status, className = '' }) {
  const variant = CLASSROOM_STATUS_VARIANTS[status] || 'neutral';
  return (
    <Badge variant={variant} className={className}>
      {status}
    </Badge>
  );
}
