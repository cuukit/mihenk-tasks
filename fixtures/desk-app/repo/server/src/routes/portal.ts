import type { IncomingMessage } from 'node:http';
import type { Router } from '../http/router.ts';
import type { PortalService } from '../portal/portalService.ts';
import { ticketIdParam } from './params.ts';

// The portal signs requesters in with a one-time link and forwards their address in this header.
function requesterEmail(req: IncomingMessage): string | null {
  const header = req.headers['x-requester-email'];
  return typeof header === 'string' && header.trim() !== '' ? header : null;
}

export function registerPortalRoutes(router: Router, portal: PortalService): void {
  router.get('/api/portal/tickets/:id', ({ params, req }) => {
    return { body: portal.view(ticketIdParam(params.id), requesterEmail(req)) };
  });

  router.post('/api/portal/tickets/:id/reopen', ({ params, req }) => {
    return { body: portal.reopen(ticketIdParam(params.id), requesterEmail(req)) };
  });
}
