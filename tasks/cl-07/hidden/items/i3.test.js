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

test('the catalog summary leaves out an inactive category and its products', async () => {
  const before = await storefront(server, 'GET', '/catalog/summary');
  assert.deepEqual(before.body.categories.map((c) => [c.slug, c.productCount]), [['coffee', 1], ['iced', 2]]);
  assert.equal(before.body.productCount, 3);

  await setActive(server, data.iced.id, false);
  const off = await storefront(server, 'GET', '/catalog/summary');
  assert.equal(off.status, 200);
  assert.deepEqual(off.body.categories.map((c) => [c.slug, c.productCount]), [['coffee', 1]]);
  assert.equal(off.body.productCount, 1);

  await setActive(server, data.iced.id, true);
  const on = await storefront(server, 'GET', '/catalog/summary');
  assert.deepEqual(on.body.categories.map((c) => [c.slug, c.productCount]), [['coffee', 1], ['iced', 2]]);
  assert.equal(on.body.productCount, 3);
});
