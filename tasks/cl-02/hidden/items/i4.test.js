// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, startTestServer } from '../test/helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
  await createProduct(server.request, { sku: 'LIVE', name: 'Live', initialStock: 1 });
  await createProduct(server.request, { sku: 'GONE', name: 'Gone', initialStock: 0, active: false });
  const hidden = await createProduct(server.request, { sku: 'HID', name: 'Hidden later', initialStock: 2 });
  await server.request('PATCH', `/products/${hidden.id}`, { body: { active: false } });
});
after(() => server.close());

test('inactive products are never listed as low on stock', async () => {
  const res = await server.request('GET', '/products/low-stock');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items.map((p) => p.sku), ['LIVE']);
});
