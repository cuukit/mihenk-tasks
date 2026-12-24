import { NotFoundError } from '../errors.ts';
import type { Router } from '../http/router.ts';
import type { Services } from '../services/index.ts';
import { ticketIdParam } from './params.ts';

export function registerTimeRoutes(router: Router, services: Services): void {
  router.get('/api/tickets/:id/time', ({ params }) => {
    return { body: services.time.list(ticketIdParam(params.id)) };
  });

  router.post('/api/tickets/:id/time', async ({ params, body, userId }) => {
    const id = ticketIdParam(params.id);
    return { status: 201, body: services.time.log(id, await body(), userId) };
  });

  router.delete('/api/tickets/:id/time/:entryId', ({ params, userId }) => {
    const id = ticketIdParam(params.id);
    if (!/^\d+$/.test(params.entryId)) throw new NotFoundError(`Time entry ${params.entryId} was not found.`);
    services.time.remove(id, Number(params.entryId), userId);
    return { status: 204 };
  });
}
