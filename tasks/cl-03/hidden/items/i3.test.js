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

test('lastOrderAt is when the customer last placed an order, whatever its status', async () => {
  const email = 'max@example.com';
  server.clock.set('2026-03-01T09:00:00.000Z');
  await placeOrder(server.request, product.id, 1, { customerEmail: email });
  server.clock.set('2026-03-03T16:45:00.000Z');
  const latest = await placeOrder(server.request, product.id, 1, { customerEmail: email });
  await cancel(latest);
  server.clock.set('2026-03-02T12:00:00.000Z');
  await placeOrder(server.request, product.id, 1, { customerEmail: 'someone@example.com' });

  const res = await summary(email);
  assert.equal(res.status, 200);
  assert.equal(res.body.lastOrderAt, '2026-03-03T16:45:00.000Z');
});
