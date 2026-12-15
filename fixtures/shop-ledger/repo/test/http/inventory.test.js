import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, placeOrder, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
});
after(() => server.close());

const stock = async (id) => (await server.request('GET', `/products/${id}/stock`)).body;

test('placing an order reserves stock, paying takes it out', async () => {
  const product = await createProduct(server.request, { sku: 'INV-1', initialStock: 5 });
  const order = await placeOrder(server.request, product.id, 2);
  assert.deepEqual(await stock(product.id), { productId: product.id, onHand: 5, reserved: 2, available: 3 });
  await server.request('POST', `/orders/${order.id}/pay`, { key: STOREFRONT_KEY, body: { paymentRef: 'ch_1' } });
  assert.deepEqual(await stock(product.id), { productId: product.id, onHand: 3, reserved: 0, available: 3 });
});

test('an order larger than what is available is refused', async () => {
  const product = await createProduct(server.request, { sku: 'INV-2', initialStock: 1 });
  const res = await server.request('POST', '/orders', {
    key: STOREFRONT_KEY,
    body: { customerEmail: 'a@example.com', items: [{ productId: product.id, quantity: 2 }] },
  });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'INSUFFICIENT_STOCK');
});

test('onHand cannot go below what is reserved', async () => {
  const product = await createProduct(server.request, { sku: 'INV-3', initialStock: 4 });
  await placeOrder(server.request, product.id, 3);
  const res = await server.request('PUT', `/products/${product.id}/stock`, { body: { onHand: 2 } });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'STOCK_BELOW_RESERVED');
});
