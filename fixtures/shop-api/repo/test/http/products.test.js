import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCategory, createProduct, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
let coffee;
let gear;

before(async () => {
  server = await startTestServer();
  coffee = await createCategory(server.request, 'Coffee');
  gear = await createCategory(server.request, 'Gear');
  await createProduct(server.request, { sku: 'C-1', name: 'Kenya', categoryId: coffee.id, priceCents: 1600 });
  await createProduct(server.request, { sku: 'C-2', name: 'Brazil', categoryId: coffee.id, priceCents: 1200 });
  await createProduct(server.request, { sku: 'G-1', name: 'Kettle', categoryId: gear.id, priceCents: 6900 });
});
after(() => server.close());

test('lists active products sorted by name', async () => {
  const res = await server.request('GET', '/products', { key: STOREFRONT_KEY });
  assert.equal(res.status, 200);
  assert.deepEqual(
    res.body.items.map((p) => p.name),
    ['Brazil', 'Kenya', 'Kettle'],
  );
  assert.equal(res.body.total, 3);
  assert.equal(res.body.page, 1);
});

test('filters by category slug and by name', async () => {
  const byCategory = await server.request('GET', '/products?category=coffee');
  assert.deepEqual(
    byCategory.body.items.map((p) => p.sku),
    ['C-2', 'C-1'],
  );
  const byName = await server.request('GET', '/products?q=KE');
  assert.deepEqual(
    byName.body.items.map((p) => p.sku),
    ['C-1', 'G-1'],
  );
  const unknown = await server.request('GET', '/products?category=nope');
  assert.equal(unknown.body.total, 0);
});

test('paginates', async () => {
  const first = await server.request('GET', '/products?limit=2');
  assert.equal(first.body.items.length, 2);
  assert.equal(first.body.hasMore, true);
  const bad = await server.request('GET', '/products?limit=0');
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.code, 'VALIDATION_ERROR');
  assert.equal(bad.body.error.details[0].field, 'limit');
});

test('validates new products', async () => {
  const res = await server.request('POST', '/products', {
    body: { sku: 'bad sku', name: '', priceCents: -1, categoryId: coffee.id, color: 'red' },
  });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body.error.details.map((d) => d.field).sort(), ['color', 'name', 'priceCents', 'sku']);
});

test('refuses an unknown category and a duplicate SKU', async () => {
  const unknown = await server.request('POST', '/products', {
    body: { sku: 'X-1', name: 'X', priceCents: 1, categoryId: 'cat_999999' },
  });
  assert.equal(unknown.status, 422);
  assert.equal(unknown.body.error.code, 'UNKNOWN_CATEGORY');
  const dup = await server.request('POST', '/products', {
    body: { sku: 'C-1', name: 'Other', priceCents: 1, categoryId: coffee.id },
  });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.error.code, 'SKU_IN_USE');
});

test('updates keep the slug; archiving hides the product', async () => {
  const product = await createProduct(server.request, { sku: 'T-1', name: 'Temp', categoryId: gear.id });
  const renamed = await server.request('PATCH', `/products/${product.id}`, { body: { name: 'Renamed', priceCents: 5 } });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.body.slug, 'temp');
  assert.equal(renamed.body.priceCents, 5);
  assert.equal((await server.request('DELETE', `/products/${product.id}`)).status, 204);
  const list = await server.request('GET', '/products?q=renamed');
  assert.equal(list.body.total, 0);
  const still = await server.request('GET', `/products/${product.id}`);
  assert.equal(still.body.active, false);
});

test('finds a product by its slug, and gives a repeated name its own slug', async () => {
  const first = await createProduct(server.request, { sku: 'D-1', name: 'Drip Kettle', categoryId: gear.id });
  const second = await createProduct(server.request, { sku: 'D-2', name: 'Drip kettle', categoryId: gear.id });
  assert.equal(first.slug, 'drip-kettle');
  assert.equal(second.slug, 'drip-kettle-2');
  const res = await server.request('GET', '/products/by-slug/drip-kettle-2', { key: STOREFRONT_KEY });
  assert.equal(res.status, 200);
  assert.equal(res.body.id, second.id);
  assert.equal((await server.request('GET', '/products/by-slug/no-such-thing')).status, 404);
});
