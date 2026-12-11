import { STATUS_LABELS } from '../../../shared/status.ts';
import type { Status } from '../../../shared/types.ts';

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge badge-status-${status}`}>{STATUS_LABELS[status]}</span>;
}
