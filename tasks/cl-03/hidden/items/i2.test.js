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

test('totalSpentCents adds up the totals of paid, shipped and delivered orders only', async () => {
  const email = 'lee@example.com';
  const paid = await placeOrder(server.request, product.id, 1, { customerEmail: email });
  await pay(paid);
  const shipped = await placeOrder(server.request, product.id, 2, { customerEmail: email });
  await pay(shipped);
  await server.request('POST', `/orders/${shipped.id}/ship`, { body: { trackingNumber: 'TRK-1' } });
  const delivered = await placeOrder(server.request, product.id, 6, { customerEmail: email });
  await pay(delivered);
  await server.request('POST', `/orders/${delivered.id}/ship`, { body: { trackingNumber: 'TRK-2' } });
  await server.request('POST', `/orders/${delivered.id}/deliver`);
  await placeOrder(server.request, product.id, 3, { customerEmail: email });
  await cancel(await placeOrder(server.request, product.id, 4, { customerEmail: email }));

  const res = await summary(email);
  assert.equal(res.status, 200);
  assert.equal(res.body.totalSpentCents, paid.totalCents + shipped.totalCents + delivered.totalCents);
});
