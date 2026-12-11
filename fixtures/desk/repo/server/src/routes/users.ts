import type { Router } from '../http/router.ts';
import type { Services } from '../services/index.ts';

export function registerUserRoutes(router: Router, services: Services): void {
  // Everyone who ever worked on the desk, so old tickets can still show who handled them.
  router.get('/api/users', () => ({ body: services.users.list() }));

  router.patch('/api/users/:id', async ({ params, body }) => {
    return { body: services.users.update(params.id, await body()) };
  });
}
