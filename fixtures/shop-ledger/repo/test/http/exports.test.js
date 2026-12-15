import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createProduct, parseCsv, placeOrder, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
});
after(() => server.close());

test('exports orders oldest first with decimal amounts', async () => {
  const product = await createProduct(server.request, { sku: 'EXP-1', priceCents: 1999, initialStock: 10 });
  const first = await placeOrder(server.request, product.id, 1, { customerEmail: 'b@example.com' });
  server.clock.advance(1000);
  const second = await placeOrder(server.request, product.id, 3);
  await server.request('POST', `/orders/${second.id}/pay`, { key: STOREFRONT_KEY, body: { paymentRef: 'ch_9' } });

  const res = await server.request('GET', '/exports/orders.csv');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/csv/);
  const rows = parseCsv(res.text);
  assert.deepEqual(rows.map((r) => r.order_id), [first.id, second.id]);
  assert.equal(rows[0].customer_email, 'b@example.com');
  assert.equal(rows[0].subtotal, '19.99');
  assert.equal(rows[1].status, 'paid');
  assert.equal(rows[1].items, '3');
  assert.equal(rows[1].total, '64.77');
});

test('the export is for the back office only', async () => {
  const res = await server.request('GET', '/exports/orders.csv', { key: STOREFRONT_KEY });
  assert.equal(res.status, 403);
});
