import type { Router } from '../http/router.ts';
import type { Repositories } from '../repositories/types.ts';

/** Read-only lists the forms and filters are built from. */
export function registerDirectoryRoutes(router: Router, repos: Repositories): void {
  router.get('/api/health', () => ({ body: { ok: true } }));
  router.get('/api/labels', () => ({ body: repos.tickets.labelsInUse() }));
}
