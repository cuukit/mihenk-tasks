import { SLA_TARGET_HOURS } from './priority.ts';
import type { Priority, Ticket } from './types.ts';

const HOUR = 60 * 60 * 1000;

/** A ticket is "due soon" in the last hour before its target. */
export const DUE_SOON_MS = HOUR;

export type SlaState = 'on_track' | 'due_soon' | 'breached' | 'met';

export const SLA_STATE_LABELS: Record<SlaState, string> = {
  on_track: 'On track',
  due_soon: 'Due soon',
  breached: 'Breached',
  met: 'Met',
};

export function computeSlaDueAt(createdAt: string, priority: Priority): string {
  return new Date(Date.parse(createdAt) + SLA_TARGET_HOURS[priority] * HOUR).toISOString();
}

export function slaState(
  ticket: Pick<Ticket, 'slaDueAt' | 'resolvedAt'>,
  now: Date,
): SlaState {
  const due = Date.parse(ticket.slaDueAt);
  if (ticket.resolvedAt !== null) {
    return Date.parse(ticket.resolvedAt) <= due ? 'met' : 'breached';
  }
  const left = due - now.getTime();
  if (left < 0) return 'breached';
  if (left <= DUE_SOON_MS) return 'due_soon';
  return 'on_track';
}

/** Milliseconds until the target; negative once it has passed. */
export function slaRemainingMs(ticket: Pick<Ticket, 'slaDueAt'>, now: Date): number {
  return Date.parse(ticket.slaDueAt) - now.getTime();
}
