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
  beans = await createProduct(server.request, { sku: 'B-1', name: 'Beans', priceCents: 1450, initialStock: 3, categoryId: cat.id });
  await server.request('POST', '/coupons', { body: { code: 'ONCE', type: 'fixed', value: 300, maxRedemptions: 1 } });
});
after(() => server.close());

const quote = (body) => server.request('POST', '/cart/quote', { key: STOREFRONT_KEY, body });

test('quotes what checkout would charge', async () => {
  const cart = { customerId: customer.id, items: [{ productId: beans.id, quantity: 2 }], couponCode: 'once' };
  const quoted = await quote(cart);
  assert.equal(quoted.status, 200);
  assert.deepEqual(quoted.body, {
    customerId: customer.id,
    items: [{ productId: beans.id, sku: 'B-1', name: 'Beans', quantity: 2, unitPriceCents: 1450, lineTotalCents: 2900 }],
    couponCode: 'ONCE',
    subtotalCents: 2900,
    discountCents: 300,
    shippingCents: 499,
    taxCents: 208,
    totalCents: 3307,
  });
  const placed = await server.request('POST', '/orders', { key: STOREFRONT_KEY, body: cart });
  for (const field of ['items', 'subtotalCents', 'discountCents', 'shippingCents', 'taxCents', 'totalCents']) {
    assert.deepEqual(placed.body[field], quoted.body[field], field);
  }
});

test('reserves nothing and redeems nothing', async () => {
  const before = (await server.request('GET', `/inventory/${beans.id}`)).body;
  const res = await quote({ customerId: customer.id, items: [{ productId: beans.id, quantity: 1 }] });
  assert.equal(res.status, 200);
  assert.deepEqual((await server.request('GET', `/inventory/${beans.id}`)).body, before);
  assert.equal((await server.request('GET', '/coupons/ONCE')).body.timesRedeemed, 1);
});

test('refuses what checkout refuses', async () => {
  const used = await quote({ customerId: customer.id, items: [{ productId: beans.id, quantity: 1 }], couponCode: 'ONCE' });
  assert.equal(used.status, 422);
  assert.equal(used.body.error.code, 'COUPON_EXHAUSTED');
  const nobody = await quote({ customerId: 'cus_999999', items: [{ productId: beans.id, quantity: 1 }] });
  assert.equal(nobody.body.error.code, 'UNKNOWN_CUSTOMER');
  const invalid = await quote({ customerId: customer.id, items: [] });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.details[0].field, 'items');
});
