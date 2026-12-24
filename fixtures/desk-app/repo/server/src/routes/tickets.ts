import { parseTicketQuery } from '../../../shared/query.ts';
import { ValidationError } from '../errors.ts';
import type { Router } from '../http/router.ts';
import type { Repositories } from '../repositories/types.ts';
import type { Services } from '../services/index.ts';
import { ticketIdParam } from './params.ts';

export function registerTicketRoutes(router: Router, services: Services, repos: Repositories): void {
  router.get('/api/tickets', ({ query }) => {
    const parsed = parseTicketQuery(query);
    if (!parsed.ok) throw new ValidationError(parsed.errors);
    return { body: services.tickets.list(parsed.value) };
  });

  router.post('/api/tickets', async ({ body, userId }) => {
    return { status: 201, body: services.tickets.create(await body(), userId) };
  });

  router.get('/api/tickets/:id', ({ params }) => {
    return { body: services.tickets.get(ticketIdParam(params.id)) };
  });

  router.patch('/api/tickets/:id', async ({ params, body, userId }) => {
    const id = ticketIdParam(params.id);
    return { body: services.tickets.update(id, await body(), userId) };
  });

  router.get('/api/tickets/:id/activity', ({ params }) => {
    const ticket = services.tickets.get(ticketIdParam(params.id));
    return { body: repos.activity.listByTicket(ticket.id) };
  });
}
