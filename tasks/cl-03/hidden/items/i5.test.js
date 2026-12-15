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

test('an email with no orders gets an empty summary, not a 404', async () => {
  const res = await summary('nobody@example.com');
  assert.equal(res.status, 200);
  assert.equal(res.body.orderCount, 0);
  assert.equal(res.body.totalSpentCents, 0);
  assert.equal(res.body.lastOrderAt ?? null, null);
});
