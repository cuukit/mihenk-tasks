import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCategory, createCustomer, createProduct, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
let customer;
let beans;
let kettle;

before(async () => {
  server = await startTestServer();
  const cat = await createCategory(server.request);
  customer = await createCustomer(server.request);
  beans = await createProduct(server.request, { sku: 'B-1', name: 'Beans', priceCents: 1450, initialStock: 10, categoryId: cat.id });
  kettle = await createProduct(server.request, { sku: 'K-1', name: 'Kettle', priceCents: 6900, initialStock: 2, categoryId: cat.id });
  await server.request('POST', '/coupons', { body: { code: 'TENOFF', type: 'percent', value: 10 } });
});
after(() => server.close());

const placeOrder = (body) => server.request('POST', '/orders', { key: STOREFRONT_KEY, body });

test('places an order with captured prices and totals', async () => {
  const res = await placeOrder({ customerId: customer.id, items: [{ productId: beans.id, quantity: 2 }] });
  assert.equal(res.status, 201);
  assert.equal(res.body.status, 'pending');
  assert.equal(res.body.items[0].unitPriceCents, 1450);
  assert.equal(res.body.items[0].lineTotalCents, 2900);
  assert.equal(res.body.subtotalCents, 2900);
  assert.equal(res.body.shippingCents, 499);
  assert.equal(res.body.taxCents, 232);
  assert.equal(res.body.totalCents, 3631);
  assert.equal(res.body.createdAt, '2026-03-01T10:00:00.000Z');
});

test('applies a coupon and counts the redemption', async () => {
  const res = await placeOrder({
    customerId: customer.id,
    items: [{ productId: kettle.id, quantity: 1 }],
    couponCode: 'tenoff',
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.couponCode, 'TENOFF');
  assert.equal(res.body.discountCents, 690);
  assert.equal(res.body.shippingCents, 0);
  const coupon = await server.request('GET', '/coupons/TENOFF');
  assert.equal(coupon.body.timesRedeemed, 1);
});

test('refuses unknown customers, products and coupons', async () => {
  const noCustomer = await placeOrder({ customerId: 'cus_999999', items: [{ productId: beans.id, quantity: 1 }] });
  assert.equal(noCustomer.status, 422);
  assert.equal(noCustomer.body.error.code, 'UNKNOWN_CUSTOMER');
  const noProduct = await placeOrder({ customerId: customer.id, items: [{ productId: 'prd_999999', quantity: 1 }] });
  assert.equal(noProduct.body.error.code, 'UNKNOWN_PRODUCT');
  const noCoupon = await placeOrder({
    customerId: customer.id,
    items: [{ productId: beans.id, quantity: 1 }],
    couponCode: 'NOPE',
  });
  assert.equal(noCoupon.body.error.code, 'UNKNOWN_COUPON');
});

test('refuses orders beyond available stock, counting repeated lines together', async () => {
  const res = await placeOrder({
    customerId: customer.id,
    items: [
      { productId: kettle.id, quantity: 1 },
      { productId: kettle.id, quantity: 1 },
    ],
  });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'INSUFFICIENT_STOCK');
  assert.deepEqual(res.body.error.details, [{ productId: kettle.id, requested: 2, available: 1 }]);
});

test('reserves stock, commits it on payment and releases it on cancellation', async () => {
  const before = (await server.request('GET', `/inventory/${beans.id}`)).body;
  const order = (await placeOrder({ customerId: customer.id, items: [{ productId: beans.id, quantity: 3 }] })).body;
  const reserved = (await server.request('GET', `/inventory/${beans.id}`)).body;
  assert.equal(reserved.reserved, before.reserved + 3);
  assert.equal(reserved.available, before.available - 3);

  const cancelled = await server.request('POST', `/orders/${order.id}/cancel`, { key: STOREFRONT_KEY });
  assert.equal(cancelled.body.status, 'cancelled');
  const released = (await server.request('GET', `/inventory/${beans.id}`)).body;
  assert.deepEqual(released, before);

  const again = await server.request('POST', `/orders/${order.id}/cancel`, { key: STOREFRONT_KEY });
  assert.equal(again.status, 409);
  assert.equal(again.body.error.code, 'INVALID_STATE');

  const paidOrder = (await placeOrder({ customerId: customer.id, items: [{ productId: beans.id, quantity: 1 }] })).body;
  const paid = await server.request('POST', `/orders/${paidOrder.id}/pay`, { key: STOREFRONT_KEY });
  assert.equal(paid.body.status, 'paid');
  const afterPay = (await server.request('GET', `/inventory/${beans.id}`)).body;
  assert.equal(afterPay.onHand, before.onHand - 1);
});

test('lists orders newest first and filters by status', async () => {
  server.clock.advance(60_000);
  const latest = (await placeOrder({ customerId: customer.id, items: [{ productId: beans.id, quantity: 1 }] })).body;
  const list = await server.request('GET', `/orders?customerId=${customer.id}`);
  assert.equal(list.body.items[0].id, latest.id);
  const cancelled = await server.request('GET', '/orders?status=cancelled');
  assert.ok(cancelled.body.items.every((o) => o.status === 'cancelled'));
  const bad = await server.request('GET', '/orders?status=lost');
  assert.equal(bad.status, 400);
});

test('a later price change leaves placed orders as they were', async () => {
  const placed = (await placeOrder({ customerId: customer.id, items: [{ productId: beans.id, quantity: 2 }] })).body;
  await server.request('PATCH', `/products/${beans.id}`, { body: { priceCents: 990 } });
  const after = (await server.request('GET', `/orders/${placed.id}`, { key: STOREFRONT_KEY })).body;
  assert.deepEqual(after, placed);
  await server.request('PATCH', `/products/${beans.id}`, { body: { priceCents: 1450 } });
});
