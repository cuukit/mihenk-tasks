// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, startTestServer } from '../test/helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
  await createProduct(server.request, { sku: 'ZETA', name: 'Zeta lamp', initialStock: 3 });
  await createProduct(server.request, { sku: 'BETA', name: 'Beta mug', initialStock: 1 });
  await createProduct(server.request, { sku: 'ALPHA', name: 'Alpha jar', initialStock: 3 });
  await createProduct(server.request, { sku: 'NULL', name: 'Null tray', initialStock: 0 });
});
after(() => server.close());

test('low stock lists the fewest available first, then by name', async () => {
  const res = await server.request('GET', '/products/low-stock');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items.map((p) => p.sku), ['NULL', 'BETA', 'ALPHA', 'ZETA']);
});
