// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import { applyDiscount, registerDiscountRule } from '../src/pricing/discounts.js';

// A rule of the kind marketing asked for: `value` cents off per full $100.
registerDiscountRule('per-hundred-hidden', (coupon, subtotalCents) => Math.floor(subtotalCents / 10_000) * coupon.value);
registerDiscountRule('too-generous-hidden', () => 1_000_000_000);
registerDiscountRule('negative-hidden', () => -250);

let app;
let base;
let customer;
let product;

async function request(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'x-api-key': 'dev-admin-key', ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : undefined };
}

async function ok(method, path, body) {
  const res = await request(method, path, body);
  assert.ok(res.status < 300, `${method} ${path} -> ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

before(async () => {
  app = createApp({ seed: false, clock: { now: () => new Date('2026-05-01T12:00:00.000Z') } });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const category = await ok('POST', '/categories', { name: 'Gear' });
  customer = await ok('POST', '/customers', { name: 'Buyer', email: 'buyer@example.com' });
  product = await ok('POST', '/products', { sku: 'G-1', name: 'Grinder', priceCents: 12_500, categoryId: category.id, initialStock: 100 });
});

after(() => new Promise((resolve) => app.server.close(resolve)));

const order = (quantity, couponCode) =>
  request('POST', '/orders', { customerId: customer.id, items: [{ productId: product.id, quantity }], couponCode });

test('applyDiscount keeps the behaviour of percent and fixed', () => {
  assert.equal(applyDiscount({ type: 'percent', value: 15 }, 1999), 299);
  assert.equal(applyDiscount({ type: 'percent', value: 10 }, 999), 99);
  assert.equal(applyDiscount({ type: 'percent', value: 33 }, 1001), 330);
  assert.equal(applyDiscount({ type: 'percent', value: 100 }, 4321), 4321);
  assert.equal(applyDiscount({ type: 'percent', value: 50 }, 0), 0);
  assert.equal(applyDiscount({ type: 'fixed', value: 500 }, 2000), 500);
  assert.equal(applyDiscount({ type: 'fixed', value: 500 }, 300), 300);
  assert.equal(applyDiscount({ type: 'fixed', value: 500 }, 500), 500);
});

test('applyDiscount clamps whatever a rule returns', () => {
  assert.equal(applyDiscount({ type: 'too-generous-hidden', value: 1 }, 2500), 2500);
  assert.equal(applyDiscount({ type: 'negative-hidden', value: 1 }, 2500), 0);
  assert.equal(applyDiscount({ type: 'per-hundred-hidden', value: 300 }, 25_000), 600);
});

test('applyDiscount throws for an unregistered type', () => {
  assert.throws(() => applyDiscount({ type: 'never-registered-hidden', value: 1 }, 1000));
});

test('a registered type can be created and is used by preview and checkout alike', async () => {
  const created = await request('POST', '/coupons', { code: 'HUNDREDS', type: 'per-hundred-hidden', value: 300 });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.type, 'per-hundred-hidden');

  const preview = await ok('POST', '/coupons/HUNDREDS/preview', { subtotalCents: 25_000 });
  assert.deepEqual(preview, { code: 'HUNDREDS', subtotalCents: 25_000, discountCents: 600, totalCents: 24_400 });

  const placed = await order(2, 'HUNDREDS');
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  assert.equal(placed.body.subtotalCents, 25_000);
  assert.equal(placed.body.discountCents, 600);
  assert.equal(placed.body.shippingCents, 0);
  assert.equal(placed.body.taxCents, 1952);
  assert.equal(placed.body.totalCents, 24_400 + 1952);
});

test('checkout clamps a rule that overshoots, like preview', async () => {
  await ok('POST', '/coupons', { code: 'ALLFREE', type: 'too-generous-hidden', value: 1 });
  const preview = await ok('POST', '/coupons/ALLFREE/preview', { subtotalCents: 12_500 });
  assert.equal(preview.discountCents, 12_500);
  assert.equal(preview.totalCents, 0);
  const placed = await order(1, 'ALLFREE');
  assert.equal(placed.status, 201, JSON.stringify(placed.body));
  assert.equal(placed.body.discountCents, 12_500);
  assert.equal(placed.body.taxCents, 0);
  assert.equal(placed.body.shippingCents, 499);
  assert.equal(placed.body.totalCents, 499);
});

test('unregistered types are still refused on creation', async () => {
  const res = await request('POST', '/coupons', { code: 'NOPE', type: 'buy-one-get-one', value: 1 });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  assert.ok(res.body.error.details.some((d) => d.field === 'type'));
  const zero = await request('POST', '/coupons', { code: 'ZERO', type: 'per-hundred-hidden', value: 0 });
  assert.equal(zero.status, 400);
  const over = await request('POST', '/coupons', { code: 'OVER', type: 'percent', value: 101 });
  assert.equal(over.status, 400);
});

test('percent and fixed coupons charge exactly what they did before', async () => {
  await ok('POST', '/coupons', { code: 'P15', type: 'percent', value: 15 });
  await ok('POST', '/coupons', { code: 'F20K', type: 'fixed', value: 20_000 });
  assert.equal((await ok('POST', '/coupons/P15/preview', { subtotalCents: 1999 })).discountCents, 299);

  const percent = await order(1, 'P15');
  assert.equal(percent.status, 201);
  assert.equal(percent.body.discountCents, 1875);
  assert.equal(percent.body.taxCents, 850);
  assert.equal(percent.body.totalCents, 12_500 - 1875 + 0 + 850);

  const odd = await ok('POST', '/coupons/P15/preview', { subtotalCents: 12_345 });
  assert.equal(odd.discountCents, 1851);

  const fixed = await order(1, 'F20K');
  assert.equal(fixed.body.discountCents, 12_500);
  assert.equal(fixed.body.totalCents, 499);
});

test('coupon errors are unchanged', async () => {
  await ok('POST', '/coupons', { code: 'BIGSPEND', type: 'per-hundred-hidden', value: 100, minSubtotalCents: 50_000 });
  const preview = await request('POST', '/coupons/BIGSPEND/preview', { subtotalCents: 25_000 });
  assert.equal(preview.status, 422);
  assert.equal(preview.body.error.code, 'COUPON_MIN_NOT_MET');
  const placed = await order(1, 'BIGSPEND');
  assert.equal(placed.status, 422);
  assert.equal(placed.body.error.code, 'COUPON_MIN_NOT_MET');
});
