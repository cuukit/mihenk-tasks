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
before(async () => {
  server = await start();
});
after(() => server.close());

async function paidOrder(sku, onHand, quantity) {
  const product = await server.request('POST', '/products', { sku, name: `Thing ${sku}`, priceCents: 1500, initialStock: onHand });
  assert.equal(product.status, 201, JSON.stringify(product.body));
  const placed = await server.request(
    'POST',
    '/orders',
    { customerEmail: 'cleo@example.com', items: [{ productId: product.body.id, quantity }] },
    STOREFRONT,
  );
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  const paid = await server.request('POST', `/orders/${placed.body.id}/pay`, { paymentRef: 'ch_42' }, STOREFRONT);
  assert.equal(paid.status, 200, JSON.stringify(paid.body));
  return { productId: product.body.id, orderId: placed.body.id };
}

const stock = async (productId) => (await server.request('GET', `/products/${productId}/stock`)).body;

test('the back office cancels a paid order and its units are on hand again', async () => {
  const { productId, orderId } = await paidOrder('CXL-1', 10, 3);
  assert.equal((await stock(productId)).onHand, 7);

  const res = await server.request('POST', `/orders/${orderId}/cancel`);
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.status, 'cancelled');

  const after = await stock(productId);
  assert.equal(after.onHand, 10);
  assert.equal(after.reserved, 0);
  assert.equal(after.available, 10);
  assert.equal((await server.request('GET', `/orders/${orderId}`)).body.status, 'cancelled');
});

test('the storefront may not cancel a paid order', async () => {
  const { productId, orderId } = await paidOrder('CXL-2', 5, 2);
  const res = await server.request('POST', `/orders/${orderId}/cancel`, undefined, STOREFRONT);
  assert.equal(res.status, 403);
  assert.equal((await server.request('GET', `/orders/${orderId}`)).body.status, 'paid');
  const after = await stock(productId);
  assert.equal(after.onHand, 3);
  assert.equal(after.available, 3);
});

test('a cancelled paid order cannot be cancelled again, and the stock moves once', async () => {
  const { productId, orderId } = await paidOrder('CXL-3', 4, 4);
  assert.equal((await server.request('POST', `/orders/${orderId}/cancel`)).status, 200);
  const again = await server.request('POST', `/orders/${orderId}/cancel`);
  assert.equal(again.status, 409);
  assert.equal(again.body.error.code, 'INVALID_TRANSITION');
  assert.equal((await stock(productId)).onHand, 4);
});

test('shipped and delivered orders still cannot be cancelled', async () => {
  const { productId, orderId } = await paidOrder('CXL-4', 6, 1);
  assert.equal((await server.request('POST', `/orders/${orderId}/ship`, { trackingNumber: 'TRK-1' })).status, 200);
  const shipped = await server.request('POST', `/orders/${orderId}/cancel`);
  assert.equal(shipped.status, 409);
  assert.equal(shipped.body.error.code, 'INVALID_TRANSITION');
  assert.equal((await server.request('POST', `/orders/${orderId}/deliver`)).status, 200);
  const delivered = await server.request('POST', `/orders/${orderId}/cancel`);
  assert.equal(delivered.status, 409);
  assert.equal((await stock(productId)).onHand, 5);
});

test('the storefront still cancels a pending order and its reservation is released', async () => {
  const product = await server.request('POST', '/products', { sku: 'CXL-5', name: 'Pending', priceCents: 100, initialStock: 2 });
  const placed = await server.request(
    'POST',
    '/orders',
    { customerEmail: 'cleo@example.com', items: [{ productId: product.body.id, quantity: 2 }] },
    STOREFRONT,
  );
  const res = await server.request('POST', `/orders/${placed.body.id}/cancel`, undefined, STOREFRONT);
  assert.equal(res.status, 200);
  const after = await stock(product.body.id);
  assert.equal(after.onHand, 2);
  assert.equal(after.available, 2);
});
