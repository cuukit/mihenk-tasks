// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, orderIn, returnItems, start } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

test('a delivered order can be returned; the order stays as it was', async () => {
  const product = await createProduct(server.request, { sku: 'RET-1', initialStock: 5 });
  const order = await orderIn(server, 'delivered', [{ productId: product.id, quantity: 2 }]);
  const res = await returnItems(server, order.id, { items: [{ productId: product.id, quantity: 1 }], condition: 'damaged' });
  assert.equal(res.status, 201);
  assert.equal(res.body.orderId, order.id);
  assert.equal(res.body.condition, 'damaged');
  assert.deepEqual(res.body.items, [{ productId: product.id, quantity: 1 }]);
  assert.equal(res.body.createdAt, server.clock.now().toISOString());
  assert.ok(res.body.id !== undefined && res.body.id !== null);

  const after = (await server.request('GET', `/orders/${order.id}`)).body;
  assert.equal(after.status, 'delivered');
  assert.equal(after.totalCents, order.totalCents);
  assert.deepEqual(after.items, order.items);
});

test('orders that are not delivered cannot be returned', async () => {
  const product = await createProduct(server.request, { sku: 'RET-2', initialStock: 20 });
  for (const status of ['pending', 'paid', 'shipped']) {
    const order = await orderIn(server, status, [{ productId: product.id, quantity: 1 }]);
    const res = await returnItems(server, order.id, { items: [{ productId: product.id, quantity: 1 }], condition: 'resellable' });
    assert.equal(res.status, 409, status);
    assert.equal(res.body.error.code, 'ORDER_NOT_RETURNABLE', status);
    assert.equal((await server.request('GET', `/orders/${order.id}`)).body.status, status);
  }
  const cancelled = await orderIn(server, 'pending', [{ productId: product.id, quantity: 1 }]);
  await server.request('POST', `/orders/${cancelled.id}/cancel`);
  const res = await returnItems(server, cancelled.id, { items: [{ productId: product.id, quantity: 1 }], condition: 'damaged' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'ORDER_NOT_RETURNABLE');
});

test('invalid returns are 400 and unknown orders 404', async () => {
  const product = await createProduct(server.request, { sku: 'RET-3', initialStock: 5 });
  const order = await orderIn(server, 'delivered', [{ productId: product.id, quantity: 2 }]);
  for (const body of [
    { items: [{ productId: product.id, quantity: 1 }], condition: 'lost' },
    { items: [{ productId: product.id, quantity: 1 }] },
  ]) {
    const res = await returnItems(server, order.id, body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  }
  const res = await returnItems(server, 'ord_999999', { items: [{ productId: product.id, quantity: 1 }], condition: 'damaged' });
  assert.equal(res.status, 404);
});
