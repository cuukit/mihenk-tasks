import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCategory, createProduct, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
let beans;
let mug;

before(async () => {
  server = await startTestServer();
  const cat = await createCategory(server.request);
  beans = await createProduct(server.request, { sku: 'COF-1', name: 'Beans', priceCents: 1450, categoryId: cat.id });
  mug = await createProduct(server.request, { sku: 'ACC-1', name: 'Mug', priceCents: 1800, categoryId: cat.id });
});
after(() => server.close());

const importPrices = (prices, key) => server.request('POST', '/products/prices', { body: { prices }, key });

test('updates prices by SKU and reports what it did', async () => {
  server.clock.advance(60_000);
  const res = await importPrices([
    { sku: 'COF-1', priceCents: 1350 },
    { sku: 'ACC-1', priceCents: 1800 },
    { sku: 'GONE-9', priceCents: 100 },
  ]);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { updated: [beans.id], unchanged: [mug.id], unknown: ['GONE-9'] });
  const product = await server.request('GET', `/products/${beans.id}`);
  assert.equal(product.body.priceCents, 1350);
  assert.equal(product.body.updatedAt, '2026-03-01T10:01:00.000Z');
});

test('refuses the whole file when a row is invalid', async () => {
  const res = await importPrices([
    { sku: 'COF-1', priceCents: 999 },
    { sku: '', priceCents: -5 },
  ]);
  assert.equal(res.status, 400);
  assert.deepEqual(
    res.body.error.details.map((d) => d.field),
    ['prices[1].sku', 'prices[1].priceCents'],
  );
  assert.equal((await server.request('GET', `/products/${beans.id}`)).body.priceCents, 1350);
  const notAList = await server.request('POST', '/products/prices', { body: { rows: [] } });
  assert.equal(notAList.status, 400);
});

test('is for the back office only', async () => {
  assert.equal((await importPrices([], STOREFRONT_KEY)).status, 403);
});
