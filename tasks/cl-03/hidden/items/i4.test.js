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

test('the email matches whatever its case, in the path and on the orders', async () => {
  await placeOrder(server.request, product.id, 1, { customerEmail: 'Noor@Example.com' });
  await placeOrder(server.request, product.id, 1, { customerEmail: 'noor@example.com' });
  for (const asked of ['noor@example.com', 'NOOR@EXAMPLE.COM', 'Noor@Example.com']) {
    const res = await summary(asked);
    assert.equal(res.status, 200, asked);
    assert.equal(res.body.orderCount, 2, asked);
  }
});
