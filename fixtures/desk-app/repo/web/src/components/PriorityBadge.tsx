import { PRIORITY_LABELS } from '../../../shared/priority.ts';
import type { Priority } from '../../../shared/types.ts';

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`badge badge-priority-${priority}`}>{PRIORITY_LABELS[priority]}</span>;
}
