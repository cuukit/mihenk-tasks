import { slaState } from '../../../shared/sla.ts';
import { isDone } from '../../../shared/status.ts';
import type { Summary } from '../../../shared/types.ts';
import type { Clock } from '../clock.ts';
import type { EventBus } from '../events.ts';
import type { Repositories } from '../repositories/types.ts';

/** The dashboard polls this; counting every ticket on each poll is wasteful once the desk is busy. */
const CACHE_MS = 30_000;

export interface SummaryService {
  get(): Summary;
}

export function createSummaryService(repos: Repositories, clock: Clock, bus: EventBus): SummaryService {
  let cached: { summary: Summary; computedAt: number } | null = null;

  // Any change to a ticket can move a count, so drop the cached numbers.
  bus.subscribe((event) => {
    if (event.type === 'ticket.created' || event.type === 'ticket.updated') cached = null;
  });

  function compute(): Summary {
    const now = clock.now();
    const summary: Summary = { open: 0, inProgress: 0, unassigned: 0, dueSoon: 0, breached: 0 };
    for (const ticket of repos.tickets.search({}, 'newest')) {
      if (isDone(ticket.status)) continue;
      if (ticket.status === 'open') summary.open += 1;
      if (ticket.status === 'in_progress') summary.inProgress += 1;
      if (ticket.assigneeId === null) summary.unassigned += 1;
      const state = slaState(ticket, now);
      if (state === 'due_soon') summary.dueSoon += 1;
      if (state === 'breached') summary.breached += 1;
    }
    return summary;
  }

  return {
    get() {
      if (cached && Date.now() - cached.computedAt < CACHE_MS) return cached.summary;
      cached = { summary: compute(), computedAt: Date.now() };
      return cached.summary;
    },
  };
}
