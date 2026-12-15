// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';

const ADMIN = 'dev-admin-key';
const STOREFRONT = 'dev-storefront-key';

async function start(options = {}) {
  const app = createApp({ clock: { now: () => new Date('2026-03-02T10:00:00.000Z') }, ...options });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  async function request(method, path, body, key = ADMIN) {
    const res = await fetch(base + path, {
      method,
      headers: { 'x-api-key': key, ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    const json = (res.headers.get('content-type') ?? '').startsWith('application/json');
    return { status: res.status, body: text && json ? JSON.parse(text) : undefined, text };
  }
  return { request, close: () => new Promise((resolve) => app.server.close(resolve)) };
}

let server;
let productId;
before(async () => {
  server = await start();
  const product = await server.request('POST', '/products', { sku: 'HLD-1', name: 'Lamp', priceCents: 4000, initialStock: 50 });
  productId = product.body.id;
});
after(() => server.close());

async function order({ pay = true } = {}) {
  const placed = await server.request(
    'POST',
    '/orders',
    { customerEmail: 'risk@example.com', items: [{ productId, quantity: 1 }] },
    STOREFRONT,
  );
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  if (pay) {
    const paid = await server.request('POST', `/orders/${placed.body.id}/pay`, { paymentRef: 'ch_7' }, STOREFRONT);
    assert.equal(paid.status, 200, JSON.stringify(paid.body));
  }
  return placed.body.id;
}

const statusOf = async (id) => (await server.request('GET', `/orders/${id}`)).body.status;
const stock = async () => (await server.request('GET', `/products/${productId}/stock`)).body;

test('a held order cannot ship until it is released', async () => {
  const id = await order();
  const before = await stock();

  const held = await server.request('POST', `/orders/${id}/hold`, { reason: 'card used in three countries today' });
  assert.equal(held.status, 200, JSON.stringify(held.body));
  assert.equal(held.body.status, 'on_hold');
  assert.equal(await statusOf(id), 'on_hold');
  assert.deepEqual(await stock(), before);

  const ship = await server.request('POST', `/orders/${id}/ship`, { trackingNumber: 'TRK-9' });
  assert.equal(ship.status, 409);
  assert.equal(ship.body.error.code, 'INVALID_TRANSITION');
  assert.equal(await statusOf(id), 'on_hold');

  const released = await server.request('POST', `/orders/${id}/release`);
  assert.equal(released.status, 200, JSON.stringify(released.body));
  assert.equal(released.body.status, 'paid');
  assert.deepEqual(await stock(), before);

  const shipped = await server.request('POST', `/orders/${id}/ship`, { trackingNumber: 'TRK-9' });
  assert.equal(shipped.status, 200);
  assert.equal(shipped.body.status, 'shipped');
});

test('held orders are listed by status', async () => {
  const id = await order();
  await server.request('POST', `/orders/${id}/hold`, { reason: 'address check' });
  const res = await server.request('GET', '/orders?status=on_hold&limit=100', undefined, STOREFRONT);
  assert.equal(res.status, 200);
  assert.ok(res.body.items.some((o) => o.id === id));
  assert.ok(res.body.items.every((o) => o.status === 'on_hold'));
});

test('a reason is required', async () => {
  const id = await order();
  const missing = await server.request('POST', `/orders/${id}/hold`, {});
  assert.equal(missing.status, 400);
  assert.equal(missing.body.error.code, 'VALIDATION_ERROR');
  const empty = await server.request('POST', `/orders/${id}/hold`, { reason: '' });
  assert.equal(empty.status, 400);
  assert.equal(await statusOf(id), 'paid');
});

test('only paid orders can be held', async () => {
  const pending = await order({ pay: false });
  const res = await server.request('POST', `/orders/${pending}/hold`, { reason: 'x' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'INVALID_TRANSITION');
  assert.equal(await statusOf(pending), 'pending');

  const shipped = await order();
  await server.request('POST', `/orders/${shipped}/ship`, { trackingNumber: 'TRK-1' });
  const late = await server.request('POST', `/orders/${shipped}/hold`, { reason: 'x' });
  assert.equal(late.status, 409);
  assert.equal(await statusOf(shipped), 'shipped');
});

test('releasing an order that is not on hold changes nothing', async () => {
  const pending = await order({ pay: false });
  const res = await server.request('POST', `/orders/${pending}/release`);
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'INVALID_TRANSITION');
  assert.equal(await statusOf(pending), 'pending');

  const paid = await order();
  const again = await server.request('POST', `/orders/${paid}/release`);
  assert.equal(again.status, 409);
  assert.equal(await statusOf(paid), 'paid');
});

test('the storefront can neither hold nor release', async () => {
  const id = await order();
  assert.equal((await server.request('POST', `/orders/${id}/hold`, { reason: 'x' }, STOREFRONT)).status, 403);
  await server.request('POST', `/orders/${id}/hold`, { reason: 'x' });
  assert.equal((await server.request('POST', `/orders/${id}/release`, undefined, STOREFRONT)).status, 403);
  assert.equal(await statusOf(id), 'on_hold');
});
