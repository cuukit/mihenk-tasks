// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, startTestServer, STOREFRONT_KEY } from '../test/helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
  await createProduct(server.request, { sku: 'LOW', name: 'Low', initialStock: 1 });
});
after(() => server.close());

test('the storefront may not read the low-stock list', async () => {
  const res = await server.request('GET', '/products/low-stock', { key: STOREFRONT_KEY });
  assert.equal(res.status, 403);
});

test('the back office may', async () => {
  const res = await server.request('GET', '/products/low-stock');
  assert.equal(res.status, 200);
  assert.equal(res.body.items.length, 1);
});
