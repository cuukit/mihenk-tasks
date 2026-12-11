import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCategory, createCustomer, createProduct, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
let customer;
let beans;

before(async () => {
  server = await startTestServer();
  const cat = await createCategory(server.request);
  customer = await createCustomer(server.request);
  beans = await createProduct(server.request, { sku: 'B-1', name: 'Beans', priceCents: 2500, initialStock: 20, categoryId: cat.id });
});
after(() => server.close());

async function paidOrder(quantity = 1) {
  const order = (
    await server.request('POST', '/orders', {
      key: STOREFRONT_KEY,
      body: { customerId: customer.id, items: [{ productId: beans.id, quantity }] },
    })
  ).body;
  return (await server.request('POST', `/orders/${order.id}/pay`, { key: STOREFRONT_KEY })).body;
}

const stock = async () => (await server.request('GET', `/inventory/${beans.id}`)).body;

test('refunds a paid order in full, keeping its amounts', async () => {
  const order = await paidOrder(2);
  server.clock.advance(3_600_000);
  const res = await server.request('POST', `/orders/${order.id}/refund`, { body: { reason: 'arrived broken' } });
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'refunded');
  assert.equal(res.body.refundedAt, '2026-03-01T11:00:00.000Z');
  for (const field of ['items', 'subtotalCents', 'discountCents', 'shippingCents', 'taxCents', 'totalCents', 'paidAt']) {
    assert.deepEqual(res.body[field], order[field], field);
  }
  const refunds = await server.request('GET', `/orders/${order.id}/refunds`);
  assert.equal(refunds.body.items.length, 1);
  assert.match(refunds.body.items[0].id, /^rfd_\d{6}$/);
  assert.equal(refunds.body.items[0].amountCents, order.totalCents);
  assert.equal(refunds.body.items[0].reason, 'arrived broken');
  assert.equal(refunds.body.items[0].restocked, false);
});

test('puts the units back on hand only when asked to restock', async () => {
  const kept = await paidOrder(1);
  const before = await stock();
  await server.request('POST', `/orders/${kept.id}/refund`);
  assert.deepEqual(await stock(), before);

  const returned = await paidOrder(3);
  const afterPay = await stock();
  await server.request('POST', `/orders/${returned.id}/refund`, { body: { restock: true } });
  const restocked = await stock();
  assert.equal(restocked.onHand, afterPay.onHand + 3);
  assert.equal(restocked.reserved, afterPay.reserved);
});

test('only paid orders can be refunded, once', async () => {
  const pending = (
    await server.request('POST', '/orders', {
      key: STOREFRONT_KEY,
      body: { customerId: customer.id, items: [{ productId: beans.id, quantity: 1 }] },
    })
  ).body;
  const notPaid = await server.request('POST', `/orders/${pending.id}/refund`);
  assert.equal(notPaid.status, 409);
  assert.equal(notPaid.body.error.code, 'INVALID_STATE');

  const paid = await paidOrder();
  assert.equal((await server.request('POST', `/orders/${paid.id}/refund`)).status, 200);
  assert.equal((await server.request('POST', `/orders/${paid.id}/refund`)).status, 409);
  assert.equal((await server.request('GET', `/orders/${paid.id}/refunds`)).body.items.length, 1);
});

test('validates the refund body and is for the back office only', async () => {
  const paid = await paidOrder();
  const bad = await server.request('POST', `/orders/${paid.id}/refund`, { body: { restock: 'yes', note: 'x' } });
  assert.equal(bad.status, 400);
  assert.deepEqual(bad.body.error.details.map((d) => d.field).sort(), ['note', 'restock']);
  assert.equal((await server.request('POST', `/orders/${paid.id}/refund`, { key: STOREFRONT_KEY })).status, 403);
  assert.equal((await server.request('POST', '/orders/ord_999999/refund')).status, 404);
});

test('refunded orders can be listed by status', async () => {
  const res = await server.request('GET', '/orders?status=refunded');
  assert.equal(res.status, 200);
  assert.ok(res.body.items.length >= 3);
  assert.ok(res.body.items.every((o) => o.status === 'refunded'));
});
