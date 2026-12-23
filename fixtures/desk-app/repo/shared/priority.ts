import type { Priority } from './types.ts';

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  urgent: 'Urgent',
};

/** Hours from creation until a ticket must be resolved. See "SLA rules" in CONTRIBUTING.md. */
export const SLA_TARGET_HOURS: Record<Priority, number> = {
  urgent: 4,
  high: 8,
  normal: 24,
  low: 72,
};
