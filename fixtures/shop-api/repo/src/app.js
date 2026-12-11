import http from 'node:http';
import { systemClock } from './clock.js';
import { loadConfig, mergeConfig } from './config.js';
import { AppError, MethodNotAllowedError, toErrorResponse } from './http/errors.js';
import { createLogger } from './http/logger.js';
import { authenticate, authorize } from './http/middleware/apiKey.js';
import { requestIdFor } from './http/middleware/requestId.js';
import { parseRequestUrl, readJsonBody } from './http/request.js';
import { send, sendJson } from './http/response.js';
import { createMemoryStore } from './persistence/memoryStore.js';
import { createRepositories } from './persistence/repositories/index.js';
import { buildRouter } from './routes/index.js';
import { seedStore } from './seed/seed.js';
import { createServices } from './services/index.js';

const BODY_METHODS = new Set(['POST', 'PUT', 'PATCH']);

// Builds the whole application without listening. Options:
//   env     environment variables for loadConfig (default: none, i.e. defaults)
//   config  overrides merged over the loaded config
//   clock   { now(): Date } (default: the system clock)
//   store   a store from createMemoryStore() (default: a new empty one)
//   seed    load the demo catalog, customers and coupons (default: false)
export function createApp(options = {}) {
  const config = mergeConfig(loadConfig(options.env ?? {}), options.config);
  const clock = options.clock ?? systemClock;
  const store = options.store ?? createMemoryStore();
  const repos = createRepositories(store);
  const services = createServices({ repos, clock, config });
  if (options.seed) seedStore(services);

  const router = buildRouter({ services, config });
  const logger = createLogger({ enabled: config.logRequests });

  async function handle(req, res) {
    const requestId = requestIdFor(req);
    const started = performance.now();
    let status = 500;
    try {
      const { pathname, query } = parseRequestUrl(req);
      const { route, params } = router.match(req.method, pathname);
      let client = null;
      if (!route.public) {
        client = authenticate(req, config.apiKeys);
        authorize(client, route.roles);
      }
      const body = BODY_METHODS.has(req.method) ? await readJsonBody(req, config.bodyLimitBytes) : undefined;
      const result = await route.handler({ req, params, query, body, client, requestId });
      status = result.status ?? 200;
      send(res, { ...result, headers: { 'x-request-id': requestId, ...result.headers } });
    } catch (err) {
      if (!(err instanceof AppError)) {
        logger.error('Unhandled error', { requestId, error: err.stack });
      }
      const response = toErrorResponse(err);
      status = response.status;
      const headers = { 'x-request-id': requestId };
      if (err instanceof MethodNotAllowedError) headers.allow = err.allowed.join(', ');
      sendJson(res, response.status, response.body, headers);
    } finally {
      logger.info('request', {
        requestId,
        method: req.method,
        url: req.url,
        status,
        ms: Math.round(performance.now() - started),
      });
    }
  }

  const server = http.createServer((req, res) => {
    handle(req, res);
  });

  return { server, store, services, config, clock };
}
