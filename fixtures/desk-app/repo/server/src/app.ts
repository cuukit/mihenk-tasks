import type { IncomingMessage, RequestListener, ServerResponse } from 'node:http';
import { recordActivity } from './activity/recorder.ts';
import { systemClock, type Clock } from './clock.ts';
import { AppError, NotFoundError } from './errors.ts';
import { createEventBus } from './events.ts';
import { readJsonBody } from './http/body.ts';
import { sendError, sendJson, sendText } from './http/respond.ts';
import { Router } from './http/router.ts';
import { consoleLogger, type Logger } from './logger.ts';
import { notifyRequesters } from './notifications/notifier.ts';
import { createPortalService } from './portal/portalService.ts';
import { createMemoryRepositories } from './repositories/memory/index.ts';
import { registerCommentRoutes } from './routes/comments.ts';
import { registerDashboardRoutes } from './routes/dashboard.ts';
import { registerDirectoryRoutes } from './routes/directory.ts';
import { registerExportRoutes } from './routes/export.ts';
import { registerPortalRoutes } from './routes/portal.ts';
import { registerReportRoutes } from './routes/reports.ts';
import { registerTicketRoutes } from './routes/tickets.ts';
import { registerTimeRoutes } from './routes/time.ts';
import { registerUserRoutes } from './routes/users.ts';
import { seedDemoData, seedUsers } from './seed.ts';
import { createServices } from './services/index.ts';

export interface AppOptions {
  clock?: Clock;
  logger?: Logger;
  /** Adds the demo tickets, comments and time. The team's users are always there. */
  seed?: boolean;
}

export function createApp(options: AppOptions = {}): RequestListener {
  const clock = options.clock ?? systemClock;
  const logger = options.logger ?? consoleLogger;
  const repos = createMemoryRepositories();
  seedUsers(repos.db);
  if (options.seed) seedDemoData(repos, clock);

  const bus = createEventBus();
  recordActivity(bus, repos);
  notifyRequesters(bus, repos);
  const services = createServices(repos, clock, bus);
  const portal = createPortalService(repos, clock, bus);

  const router = new Router();
  registerDirectoryRoutes(router, repos);
  registerUserRoutes(router, services);
  // Before the ticket routes, which would read "export.csv" as a ticket id.
  registerExportRoutes(router, repos);
  registerTicketRoutes(router, services, repos);
  registerCommentRoutes(router, services);
  registerTimeRoutes(router, services);
  registerDashboardRoutes(router, services, repos);
  registerPortalRoutes(router, portal);
  registerReportRoutes(router, repos.db);

  return (req: IncomingMessage, res: ServerResponse) => {
    handle(req, res).catch((error: unknown) => sendError(res, error, logger));
  };

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const match = router.match(req.method ?? 'GET', url.pathname);
    if (match.kind === 'not_found') throw new NotFoundError(`No route for ${url.pathname}.`);
    if (match.kind === 'method_not_allowed') {
      throw new AppError(405, 'bad_request', `${req.method} is not allowed on ${url.pathname}.`);
    }
    const header = req.headers['x-user-id'];
    const reply = await match.handler({
      req,
      params: match.params,
      query: url.searchParams,
      userId: typeof header === 'string' && header !== '' ? header : null,
      body: () => readJsonBody(req),
    });
    if (reply.text !== undefined) sendText(res, reply.status ?? 200, reply.text, reply.headers);
    else sendJson(res, reply.status ?? 200, reply.body);
  }
}
