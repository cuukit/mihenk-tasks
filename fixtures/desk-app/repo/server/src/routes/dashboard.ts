import type { Router } from '../http/router.ts';
import type { Repositories } from '../repositories/types.ts';
import type { Services } from '../services/index.ts';

export function registerDashboardRoutes(router: Router, services: Services, repos: Repositories): void {
  router.get('/api/summary', () => ({ body: services.summary.get() }));

  // Newest first. `ticketId` narrows it to one ticket.
  router.get('/api/outbox', ({ query }) => {
    const ticketId = query.get('ticketId');
    return { body: repos.outbox.list(ticketId && /^\d+$/.test(ticketId) ? { ticketId: Number(ticketId) } : {}) };
  });
}
