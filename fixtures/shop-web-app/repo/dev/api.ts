import type { IncomingMessage } from 'node:http';
import type { Plugin } from 'vite';
import { createMemoryClient, type MemoryClient } from '../src/api/memoryClient';
import { ApiError } from '../src/api/types';

/** How late the API answers, in milliseconds: about what shoppers get from shop-api, so loading states are not invisible here. */
const DELAY_MS = Number(process.env.API_DELAY_MS ?? 120);

/**
 * shop-api's stand-in for `npm run dev`: the in-memory client behind the same
 * routes the HTTP client calls, under `/api`. Its data lives as long as the
 * dev server does.
 */
export function devApi(): Plugin {
  return {
    name: 'dev-api',
    configureServer(server) {
      const client = createMemoryClient();
      server.middlewares.use('/api', (req, res) => {
        const respond = (status: number, body: unknown) => {
          setTimeout(() => {
            res.writeHead(status, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(body));
          }, DELAY_MS);
        };
        route(client, req).then(
          (body) => (body === undefined ? respond(404, { message: `No route for ${req.method} ${req.url}` }) : respond(200, body)),
          (error: unknown) => respond(error instanceof ApiError ? error.status : 500, { message: String(error instanceof Error ? error.message : error) }),
        );
      });
    },
  };
}

/** What shop-api answers to one request; undefined when it has no such route. */
async function route(client: MemoryClient, req: IncomingMessage): Promise<unknown> {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const [resource, id, child] = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  const call = [req.method, resource, id === undefined ? '' : ':id', child].filter(Boolean).join(' ');
  switch (id === 'stock' ? `${call} stock` : call) {
    case 'GET categories':
      return client.listCategories();
    case 'GET products':
      return url.searchParams.get('active') === 'true' ? client.listProducts() : client.listAllProducts();
    case 'GET products :id':
      return client.getProduct(id);
    case 'PATCH products :id':
      return client.updateProduct(id, await json(req));
    case 'POST products :id stock':
      return client.importStock(await json(req));
    case 'GET products :id reviews':
      return client.listReviews(id);
    case 'POST products :id reviews':
      return client.createReview(await json(req));
    case 'GET promotions :id': {
      const promotion = await client.getPromotion(id);
      if (!promotion) throw new ApiError('No such promotion', 404);
      return promotion;
    }
    case 'POST orders':
      return client.createOrder(await json(req));
    case 'GET orders':
      return client.listOrders();
    case 'GET orders :id':
      return client.getOrder(id);
    case 'PATCH orders :id': {
      const { status } = await json<{ status: Parameters<MemoryClient['updateOrderStatus']>[1] }>(req);
      return client.updateOrderStatus(id, status);
    }
    default:
      return undefined;
  }
}

async function json<T>(req: IncomingMessage): Promise<T> {
  let text = '';
  for await (const chunk of req.setEncoding('utf8')) text += chunk;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError('The body is not JSON', 400);
  }
}
