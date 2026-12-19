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

const names = (res) => res.body.items.map((p) => p.name);

test('GET /products leaves out the products of an inactive category, and brings them back', async () => {
  assert.deepEqual(names(await storefront(server, 'GET', '/products')), ['Cold Brew', 'Espresso Tonic', 'Kenya']);
  await setActive(server, data.iced.id, false);
  try {
    const all = await storefront(server, 'GET', '/products');
    assert.deepEqual(names(all), ['Kenya']);
    assert.equal(all.body.total, 1);
    const filtered = await storefront(server, 'GET', '/products?category=iced');
    assert.equal(filtered.status, 200);
    assert.deepEqual(names(filtered), []);
    assert.equal(filtered.body.total, 0);
    assert.deepEqual(names(await storefront(server, 'GET', '/products?category=coffee')), ['Kenya']);
  } finally {
    await setActive(server, data.iced.id, true);
  }
  assert.deepEqual(names(await storefront(server, 'GET', '/products')), ['Cold Brew', 'Espresso Tonic', 'Kenya']);
  assert.deepEqual(names(await storefront(server, 'GET', '/products?category=iced')), ['Cold Brew', 'Espresso Tonic']);
});

test('a product of an inactive category can still be read by id and by slug', async () => {
  await setActive(server, data.iced.id, false);
  try {
    const byId = await storefront(server, 'GET', `/products/${data.coldBrew.id}`);
    assert.equal(byId.status, 200);
    assert.equal(byId.body.id, data.coldBrew.id);
    const bySlug = await storefront(server, 'GET', `/products/by-slug/${data.coldBrew.slug}`);
    assert.equal(bySlug.status, 200);
    assert.equal(bySlug.body.id, data.coldBrew.id);
    assert.deepEqual(names(await storefront(server, 'GET', '/products')), ['Kenya']);
  } finally {
    await setActive(server, data.iced.id, true);
  }
});
