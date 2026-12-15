// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, placeOrder, startTestServer, STOREFRONT_KEY } from '../test/helpers/testServer.js';

let server;
let product;
const summary = async (email, key) =>
  server.request('GET', `/customers/${encodeURIComponent(email)}/summary`, key ? { key } : {});
const pay = (order) => server.request('POST', `/orders/${order.id}/pay`, { key: STOREFRONT_KEY, body: { paymentRef: 'ch_1' } });
const cancel = (order) => server.request('POST', `/orders/${order.id}/cancel`, { key: STOREFRONT_KEY });
before(async () => {
  server = await startTestServer();
  product = await createProduct(server.request, { sku: 'SUM-1', priceCents: 1000, initialStock: 100 });
});
after(() => server.close());

test('the storefront may not read a customer summary', async () => {
  await placeOrder(server.request, product.id, 1, { customerEmail: 'pia@example.com' });
  const res = await summary('pia@example.com', STOREFRONT_KEY);
  assert.equal(res.status, 403);
  assert.equal((await summary('pia@example.com')).status, 200);
});
