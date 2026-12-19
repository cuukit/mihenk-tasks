// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { catalog, setActive, start, storefront } from './support.js';

let server;
let data;
before(async () => {
  server = await start();
  data = await catalog(server);
});
after(() => server.close());

const skus = (res) => res.body.items.map((i) => i.sku);

test('the marketplace feed leaves out the products of an inactive category', async () => {
  assert.deepEqual(skus(await storefront(server, 'GET', '/feeds/catalog')), ['ICE-1', 'ICE-2', 'COF-1']);
  await setActive(server, data.iced.id, false);
  const off = await storefront(server, 'GET', '/feeds/catalog');
  assert.equal(off.status, 200);
  assert.deepEqual(skus(off), ['COF-1']);
  await setActive(server, data.iced.id, true);
  assert.deepEqual(skus(await storefront(server, 'GET', '/feeds/catalog')), ['ICE-1', 'ICE-2', 'COF-1']);
});
