import type { Router } from '../http/router.ts';
import type { Services } from '../services/index.ts';
import { ticketIdParam } from './params.ts';

export function registerCommentRoutes(router: Router, services: Services): void {
  router.get('/api/tickets/:id/comments', ({ params }) => {
    return { body: services.comments.list(ticketIdParam(params.id)) };
  });

  router.post('/api/tickets/:id/comments', async ({ params, body, userId }) => {
    const id = ticketIdParam(params.id);
    return { status: 201, body: services.comments.add(id, await body(), userId) };
  });
}
