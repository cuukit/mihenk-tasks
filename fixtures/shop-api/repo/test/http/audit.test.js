import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCategory, createCustomer, createProduct, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
let product;
let order;

before(async () => {
  server = await startTestServer();
  const cat = await createCategory(server.request);
  product = await createProduct(server.request, { sku: 'A-1', name: 'Beans', priceCents: 1000, categoryId: cat.id });
  const customer = await createCustomer(server.request);
  server.clock.advance(1000);
  await server.request('PATCH', `/products/${product.id}`, { body: { priceCents: 900 } });
  server.clock.advance(1000);
  order = (
    await server.request('POST', '/orders', { body: { customerId: customer.id, items: [{ productId: product.id, quantity: 1 }] } })
  ).body;
  await server.request('POST', `/orders/${order.id}/pay`);
});
after(() => server.close());

test('records product and order changes, newest first', async () => {
  const res = await server.request('GET', '/audit');
  assert.equal(res.status, 200);
  assert.deepEqual(
    res.body.items.map((e) => [e.type, e.subjectId]),
    [
      ['order.paid', order.id],
      ['order.placed', order.id],
      ['product.updated', product.id],
      ['product.created', product.id],
    ],
  );
  assert.deepEqual(res.body.items[2].data, { name: 'Beans', priceCents: 900, categoryId: product.categoryId, active: true });
  assert.equal(res.body.items[2].at, '2026-03-01T10:00:01.000Z');
  assert.match(res.body.items[0].id, /^aud_\d{6}$/);
});

test('filters by type and subject', async () => {
  const updates = await server.request('GET', '/audit?type=product.updated');
  assert.equal(updates.body.total, 1);
  const forOrder = await server.request('GET', `/audit?subjectId=${order.id}`);
  assert.equal(forOrder.body.total, 2);
  const bad = await server.request('GET', '/audit?type=nope');
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.details[0].field, 'type');
});

test('is for the back office only', async () => {
  assert.equal((await server.request('GET', '/audit', { key: STOREFRONT_KEY })).status, 403);
});
