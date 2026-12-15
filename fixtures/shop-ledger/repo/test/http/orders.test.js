import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, placeOrder, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
let product;
before(async () => {
  server = await startTestServer();
  product = await createProduct(server.request, { sku: 'ORD-1', priceCents: 1250, initialStock: 100 });
});
after(() => server.close());

const post = (path, body, key = STOREFRONT_KEY) => server.request('POST', path, { key, body });

test('places an order with its totals', async () => {
  const order = await placeOrder(server.request, product.id, 2);
  assert.equal(order.status, 'pending');
  assert.equal(order.subtotalCents, 2500);
  assert.equal(order.shippingCents, 499);
  assert.equal(order.taxCents, 200);
  assert.equal(order.totalCents, 3199);
  assert.equal(order.itemCount, 2);
  assert.equal(order.items[0].lineTotalCents, 2500);
});

test('shipping is free from 50.00 of merchandise', async () => {
  const order = await placeOrder(server.request, product.id, 4);
  assert.equal(order.shippingCents, 0);
});

test('an order goes pending, paid, shipped, delivered', async () => {
  const order = await placeOrder(server.request, product.id, 1);
  assert.equal((await post(`/orders/${order.id}/pay`, { paymentRef: 'ch_2' })).body.status, 'paid');
  const shipped = await post(`/orders/${order.id}/ship`, { trackingNumber: 'TRK1' }, 'dev-admin-key');
  assert.equal(shipped.body.status, 'shipped');
  assert.equal(shipped.body.trackingNumber, 'TRK1');
  const delivered = await post(`/orders/${order.id}/deliver`, undefined, 'dev-admin-key');
  assert.equal(delivered.body.status, 'delivered');
});

test('a pending order can be cancelled and gives its stock back', async () => {
  const other = await createProduct(server.request, { sku: 'ORD-2', initialStock: 3 });
  const order = await placeOrder(server.request, other.id, 3);
  const res = await post(`/orders/${order.id}/cancel`);
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'cancelled');
  assert.equal(res.body.cancelledBy, 'storefront');
  const stock = await server.request('GET', `/products/${other.id}/stock`);
  assert.equal(stock.body.available, 3);
});

test('a change the lifecycle does not allow is a 409', async () => {
  const order = await placeOrder(server.request, product.id, 1);
  const res = await post(`/orders/${order.id}/ship`, { trackingNumber: 'TRK2' }, 'dev-admin-key');
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'INVALID_TRANSITION');
});

test('lists orders newest first and filters by status', async () => {
  server.clock.advance(60_000);
  const latest = await placeOrder(server.request, product.id, 1, { customerEmail: 'zed@example.com' });
  const res = await server.request('GET', '/orders?customerEmail=zed@example.com', { key: STOREFRONT_KEY });
  assert.deepEqual(res.body.items.map((o) => o.id), [latest.id]);
  const pending = await server.request('GET', '/orders?status=pending', { key: STOREFRONT_KEY });
  assert.ok(pending.body.items.every((o) => o.status === 'pending'));
  assert.equal(pending.body.items[0].id, latest.id);
  const bad = await server.request('GET', '/orders?status=lost', { key: STOREFRONT_KEY });
  assert.equal(bad.status, 400);
});

test('an unknown product is refused', async () => {
  const res = await post('/orders', { customerEmail: 'a@example.com', items: [{ productId: 'prd_x', quantity: 1 }] });
  assert.equal(res.status, 422);
  assert.equal(res.body.error.code, 'UNKNOWN_PRODUCT');
});

test('the back office keeps a note on an order', async () => {
  const order = await placeOrder(server.request, product.id, 1);
  const res = await server.request('PATCH', `/orders/${order.id}/note`, { body: { internalNote: 'called them' } });
  assert.equal(res.status, 200);
  const storefront = await server.request('PATCH', `/orders/${order.id}/note`, {
    key: STOREFRONT_KEY,
    body: { internalNote: 'x' },
  });
  assert.equal(storefront.status, 403);
});
