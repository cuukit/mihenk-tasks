import { createApp } from '../../src/app.js';
import { fixedClock } from '../../src/clock.js';

export const ADMIN_KEY = 'dev-admin-key';
export const STOREFRONT_KEY = 'dev-storefront-key';

// Starts the app on a random port with an empty store and a pinned clock.
export async function startTestServer(options = {}) {
  const clock = options.clock ?? fixedClock('2026-03-02T10:00:00.000Z');
  const app = createApp({ ...options, clock });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const { port } = app.server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  async function request(method, path, { body, key = ADMIN_KEY, headers = {} } = {}) {
    const res = await fetch(baseUrl + path, {
      method,
      headers: {
        ...(key ? { 'x-api-key': key } : {}),
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    });
    const text = await res.text();
    const isJson = (res.headers.get('content-type') ?? '').startsWith('application/json');
    return { status: res.status, headers: res.headers, body: text && isJson ? JSON.parse(text) : undefined, text };
  }

  return {
    app,
    clock,
    baseUrl,
    request,
    close: () => new Promise((resolve) => app.server.close(resolve)),
  };
}

export async function createProduct(request, overrides = {}) {
  const res = await request('POST', '/products', {
    body: { sku: 'SKU-1', name: 'Thing', priceCents: 1000, initialStock: 10, ...overrides },
  });
  if (res.status !== 201) throw new Error(`createProduct failed: ${JSON.stringify(res.body)}`);
  return res.body;
}

export async function placeOrder(request, productId, quantity = 1, overrides = {}) {
  const res = await request('POST', '/orders', {
    key: STOREFRONT_KEY,
    body: { customerEmail: 'ada@example.com', items: [{ productId, quantity }], ...overrides },
  });
  if (res.status !== 201) throw new Error(`placeOrder failed: ${JSON.stringify(res.body)}`);
  return res.body;
}

// Splits the finance export into objects keyed by header.
export function parseCsv(text) {
  const [header, ...rows] = text.trimEnd().split('\r\n').map((line) => line.split(','));
  return rows.map((row) => Object.fromEntries(header.map((name, i) => [name, row[i]])));
}
