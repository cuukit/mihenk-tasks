import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCategory, createCustomer, createProduct, startTestServer } from '../helpers/testServer.js';

let server;
let product;
let customer;

before(async () => {
  server = await startTestServer();
  const cat = await createCategory(server.request);
  product = await createProduct(server.request, { sku: 'I-1', initialStock: 5, categoryId: cat.id });
  customer = await createCustomer(server.request);
});
after(() => server.close());

test('reports stock levels', async () => {
  const res = await server.request('GET', `/inventory/${product.id}`);
  assert.deepEqual(res.body, { productId: product.id, onHand: 5, reserved: 0, available: 5 });
});

test('sets on-hand stock', async () => {
  const res = await server.request('PUT', `/inventory/${product.id}`, { body: { onHand: 8 } });
  assert.equal(res.status, 200);
  assert.equal(res.body.available, 8);
});

test('on-hand stock cannot go below what is reserved', async () => {
  await server.request('POST', '/orders', {
    body: { customerId: customer.id, items: [{ productId: product.id, quantity: 4 }] },
  });
  const res = await server.request('PUT', `/inventory/${product.id}`, { body: { onHand: 3 } });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'STOCK_BELOW_RESERVED');
});

test('unknown products are 404', async () => {
  assert.equal((await server.request('GET', '/inventory/prd_999999')).status, 404);
});
