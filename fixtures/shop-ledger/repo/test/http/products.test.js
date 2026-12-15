import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
});
after(() => server.close());

test('creates a product and reads it back', async () => {
  const product = await createProduct(server.request, { sku: 'MUG-1', name: 'Mug' });
  assert.match(product.id, /^prd_/);
  const res = await server.request('GET', `/products/${product.id}`, { key: STOREFRONT_KEY });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, 'Mug');
});

test('a SKU is used once', async () => {
  await createProduct(server.request, { sku: 'DUP-1' });
  const res = await server.request('POST', '/products', { body: { sku: 'DUP-1', name: 'Again', priceCents: 1 } });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'SKU_IN_USE');
});

test('the storefront may not create products', async () => {
  const res = await server.request('POST', '/products', {
    key: STOREFRONT_KEY,
    body: { sku: 'NOPE-1', name: 'Nope', priceCents: 1 },
  });
  assert.equal(res.status, 403);
});

test('lists active products by name and finds them by name', async () => {
  await createProduct(server.request, { sku: 'TEA-1', name: 'Green Tea' });
  const hidden = await createProduct(server.request, { sku: 'TEA-2', name: 'Old Tea' });
  await server.request('PATCH', `/products/${hidden.id}`, { body: { active: false } });
  const res = await server.request('GET', '/products?q=Tea', { key: STOREFRONT_KEY });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items.map((p) => p.name), ['Green Tea']);
});

test('rejects unknown fields', async () => {
  const res = await server.request('POST', '/products', {
    body: { sku: 'X-1', name: 'X', priceCents: 1, colour: 'red' },
  });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.details[0].field, 'colour');
});
