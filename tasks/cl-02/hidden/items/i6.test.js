// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, startTestServer } from '../test/helpers/testServer.js';

let server;
let plain;
before(async () => {
  plain = await startTestServer();
  for (const [sku, stock] of [['P5', 5], ['P6', 6]]) {
    await createProduct(plain.request, { sku, name: sku, initialStock: stock });
  }
  server = await startTestServer({ env: { SHOP_LOW_STOCK_THRESHOLD: '2' } });
  await createProduct(server.request, { sku: 'ONE', name: 'One', initialStock: 1 });
  await createProduct(server.request, { sku: 'TWO', name: 'Two', initialStock: 2 });
  await createProduct(server.request, { sku: 'FOUR', name: 'Four', initialStock: 4 });
});
after(async () => {
  await server.close();
  await plain.close();
});

test('SHOP_LOW_STOCK_THRESHOLD sets the default threshold', async () => {
  const res = await server.request('GET', '/products/low-stock');
  assert.equal(res.status, 200);
  assert.equal(res.body.threshold, 2);
  assert.deepEqual(res.body.items.map((p) => p.sku).sort(), ['ONE', 'TWO']);
});

test('without the variable or a threshold the default is 5', async () => {
  const res = await plain.request('GET', '/products/low-stock');
  assert.equal(res.status, 200);
  assert.equal(res.body.threshold, 5);
  assert.deepEqual(res.body.items.map((p) => p.sku), ['P5']);
});
