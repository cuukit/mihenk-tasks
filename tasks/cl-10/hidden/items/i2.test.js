// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { adjust, createProduct, placeOrder, start, stock } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

test('an adjustment below what pending orders reserved is refused and changes nothing', async () => {
  const product = await createProduct(server.request, { sku: 'RSV-1', initialStock: 3 });
  await placeOrder(server.request, product.id, 2);
  const res = await adjust(server, product.id, { delta: -2, reason: 'broken' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'STOCK_BELOW_RESERVED');
  assert.deepEqual(await stock(server, product.id), { productId: product.id, onHand: 3, reserved: 2, available: 1 });
});

test('an adjustment may bring onHand down to exactly what is reserved', async () => {
  const product = await createProduct(server.request, { sku: 'RSV-2', initialStock: 3 });
  await placeOrder(server.request, product.id, 2);
  const res = await adjust(server, product.id, { delta: -1, reason: 'broken' });
  assert.equal(res.status, 201);
});

test('without reservations onHand cannot go below zero', async () => {
  const product = await createProduct(server.request, { sku: 'RSV-3', initialStock: 1 });
  const res = await adjust(server, product.id, { delta: -2, reason: 'lost' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'STOCK_BELOW_RESERVED');
  assert.equal((await stock(server, product.id)).onHand, 1);
});
