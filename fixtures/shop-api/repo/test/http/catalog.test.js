import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCategory, createProduct, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
let coffee;
let gear;
let kenya;

before(async () => {
  server = await startTestServer();
  coffee = await createCategory(server.request, 'Coffee');
  gear = await createCategory(server.request, 'Gear');
  kenya = await createProduct(server.request, { sku: 'C-1', name: 'Kenya', categoryId: coffee.id, priceCents: 1600 });
  await createProduct(server.request, { sku: 'C-2', name: 'Brazil', categoryId: coffee.id, priceCents: 1200, initialStock: 0 });
  await createProduct(server.request, { sku: 'G-1', name: 'Kettle', categoryId: gear.id, priceCents: 6900 });
});
after(() => server.close());

test('the summary counts active products per category', async () => {
  const res = await server.request('GET', '/catalog/summary', { key: STOREFRONT_KEY });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    categories: [
      { id: coffee.id, name: 'Coffee', slug: 'coffee', productCount: 2 },
      { id: gear.id, name: 'Gear', slug: 'gear', productCount: 1 },
    ],
    productCount: 3,
  });
});

test('the feed lists active products by name with their storefront path', async () => {
  const res = await server.request('GET', '/feeds/catalog', { key: STOREFRONT_KEY });
  assert.equal(res.status, 200);
  assert.equal(res.body.generatedAt, '2026-03-01T10:00:00.000Z');
  assert.deepEqual(
    res.body.items.map((i) => [i.sku, i.url, i.category, i.priceCents, i.inStock]),
    [
      ['C-2', '/products/brazil', 'coffee', 1200, false],
      ['C-1', '/products/kenya', 'coffee', 1600, true],
      ['G-1', '/products/kettle', 'gear', 6900, true],
    ],
  );
});

test('listings carry an ETag and answer 304 while the catalog is unchanged', async () => {
  const first = await server.request('GET', '/products?category=coffee', { key: STOREFRONT_KEY });
  const etag = first.headers.get('etag');
  assert.match(etag, /^W\/".+"$/);
  const again = await server.request('GET', '/products?category=coffee', {
    key: STOREFRONT_KEY,
    headers: { 'if-none-match': etag },
  });
  assert.equal(again.status, 304);
  assert.equal(again.text, '');
});

test('a price change shows in the listing and changes the ETag', async () => {
  const before = await server.request('GET', '/products?category=coffee');
  await server.request('PATCH', `/products/${kenya.id}`, { body: { priceCents: 1500 } });
  const after = await server.request('GET', '/products?category=coffee', {
    headers: { 'if-none-match': before.headers.get('etag') },
  });
  assert.equal(after.status, 200);
  assert.notEqual(after.headers.get('etag'), before.headers.get('etag'));
  assert.equal(after.body.items.find((p) => p.id === kenya.id).priceCents, 1500);
});

test('archived products leave the listing and the summary', async () => {
  const temp = await createProduct(server.request, { sku: 'G-2', name: 'Scale', categoryId: gear.id });
  assert.equal((await server.request('GET', '/catalog/summary')).body.productCount, 4);
  await server.request('DELETE', `/products/${temp.id}`);
  const summary = await server.request('GET', '/catalog/summary');
  assert.equal(summary.body.productCount, 3);
  assert.equal(summary.body.categories.find((c) => c.id === gear.id).productCount, 1);
  const list = await server.request('GET', '/products?category=gear');
  assert.deepEqual(
    list.body.items.map((p) => p.sku),
    ['G-1'],
  );
});

test('the listing reads the same with the cache turned off', async () => {
  const uncached = await startTestServer({ config: { catalog: { cacheListings: false } } });
  try {
    const cat = await createCategory(uncached.request, 'Tea');
    await createProduct(uncached.request, { sku: 'T-1', name: 'Sencha', categoryId: cat.id });
    await createProduct(uncached.request, { sku: 'T-2', name: 'Assam', categoryId: cat.id });
    const res = await uncached.request('GET', '/products?category=tea');
    assert.deepEqual(
      res.body.items.map((p) => p.name),
      ['Assam', 'Sencha'],
    );
  } finally {
    await uncached.close();
  }
});
