// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, history, orderIn, returnItems, start, stock } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

test('resellable units go back on hand and into the history as a return', async () => {
  const product = await createProduct(server.request, { sku: 'BACK-1', initialStock: 5 });
  const order = await orderIn(server, 'delivered', [{ productId: product.id, quantity: 3 }]);
  assert.equal((await stock(server, product.id)).onHand, 2);

  server.clock.advance(3_600_000);
  const res = await returnItems(server, order.id, { items: [{ productId: product.id, quantity: 2 }], condition: 'resellable' });
  assert.equal(res.status, 201);
  assert.deepEqual(await stock(server, product.id), { productId: product.id, onHand: 4, reserved: 0, available: 4 });
  const items = await history(server, product.id);
  assert.equal(items.length, 1);
  assert.equal(items[0].productId, product.id);
  assert.equal(items[0].delta, 2);
  assert.equal(items[0].reason, 'return');
  assert.equal(items[0].onHandAfter, 4);
  assert.equal(items[0].createdAt, server.clock.now().toISOString());
});

test('damaged units change neither the stock nor the history', async () => {
  const product = await createProduct(server.request, { sku: 'BACK-2', initialStock: 5 });
  const order = await orderIn(server, 'delivered', [{ productId: product.id, quantity: 3 }]);
  const res = await returnItems(server, order.id, { items: [{ productId: product.id, quantity: 2 }], condition: 'damaged' });
  assert.equal(res.status, 201);
  assert.deepEqual(await stock(server, product.id), { productId: product.id, onHand: 2, reserved: 0, available: 2 });
  assert.deepEqual(await history(server, product.id), []);
});
