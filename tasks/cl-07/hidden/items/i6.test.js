// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { catalog, setActive, start } from './support.js';

let server;
let data;
before(async () => {
  server = await start();
  data = await catalog(server);
});
after(() => server.close());

test('the low-stock report keeps the products of an inactive category', async () => {
  const before = await server.request('GET', '/reports/low-stock');
  assert.deepEqual(before.body.items.map((r) => r.sku), ['ICE-1']);
  await setActive(server, data.iced.id, false);
  const off = await server.request('GET', '/reports/low-stock');
  assert.equal(off.status, 200);
  assert.deepEqual(off.body.items.map((r) => [r.sku, r.available]), [['ICE-1', 2]]);
});
