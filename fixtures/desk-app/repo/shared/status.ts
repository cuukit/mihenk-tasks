import type { Status } from './types.ts';

export const STATUS_LABELS: Record<Status, string> = {
  open: 'Open',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

/** Where a ticket may go from each status. Staying in the same status is always allowed. */
export const TRANSITIONS: Record<Status, readonly Status[]> = {
  open: ['in_progress', 'resolved', 'closed'],
  in_progress: ['open', 'resolved', 'closed'],
  resolved: ['open', 'closed'],
  closed: ['open'],
};

export function canTransition(from: Status, to: Status): boolean {
  return from === to || TRANSITIONS[from].includes(to);
}

export function isDone(status: Status): boolean {
  return status === 'resolved' || status === 'closed';
}
