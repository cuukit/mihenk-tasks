// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, placeOrder, startTestServer } from '../test/helpers/testServer.js';

let server;
let reserved;
before(async () => {
  server = await startTestServer();
  await createProduct(server.request, { sku: 'TWO', name: 'Two', initialStock: 2 });
  await createProduct(server.request, { sku: 'FIVE', name: 'Five', initialStock: 5 });
  await createProduct(server.request, { sku: 'NINE', name: 'Nine', initialStock: 9 });
  reserved = await createProduct(server.request, { sku: 'RSV', name: 'Reserved', initialStock: 12 });
  await placeOrder(server.request, reserved.id, 4);
});
after(() => server.close());

const skus = (res) => res.body.items.map((p) => p.sku).sort();

test('threshold sets the limit, inclusive, on available stock', async () => {
  const res = await server.request('GET', '/products/low-stock?threshold=8');
  assert.equal(res.status, 200);
  assert.equal(res.body.threshold, 8);
  assert.deepEqual(skus(res), ['FIVE', 'RSV', 'TWO']);
  const rsv = res.body.items.find((p) => p.sku === 'RSV');
  assert.deepEqual(rsv, { productId: reserved.id, sku: 'RSV', name: 'Reserved', available: 8 });
});

test('threshold=0 lists only products with nothing available', async () => {
  const res = await server.request('GET', '/products/low-stock?threshold=0');
  assert.equal(res.status, 200);
  assert.equal(res.body.threshold, 0);
  assert.deepEqual(res.body.items, []);
});
