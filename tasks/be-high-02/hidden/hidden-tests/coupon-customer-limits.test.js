// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';

let app;
let base;
let now = Date.parse('2026-05-01T12:00:00.000Z');
let product;
let customerSeq = 0;

async function request(method, path, body, key = 'dev-admin-key') {
  const res = await fetch(base + path, {
    method,
    headers: { 'x-api-key': key, ...(body ? { 'content-type': 'application/json' } : {}) },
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

async function newCustomer() {
  customerSeq += 1;
  return ok('POST', '/customers', { name: `Customer ${customerSeq}`, email: `customer${customerSeq}@example.com` });
}

function order(customer, couponCode) {
  now += 1000;
  return request(
    'POST',
    '/orders',
    { customerId: customer.id, items: [{ productId: product.id, quantity: 1 }], ...(couponCode ? { couponCode } : {}) },
    'dev-storefront-key',
  );
}

async function placed(customer, couponCode) {
  const res = await order(customer, couponCode);
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body;
}

const reserved = async () => (await ok('GET', `/inventory/${product.id}`)).reserved;
const preview = (code, body) => request('POST', `/coupons/${code}/preview`, body, 'dev-storefront-key');

before(async () => {
  app = createApp({ seed: false, clock: { now: () => new Date(now) } });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const category = await ok('POST', '/categories', { name: 'Coffee' });
  product = await ok('POST', '/products', { sku: 'CPN-1', name: 'Beans', priceCents: 3000, categoryId: category.id, initialStock: 500 });
});

after(() => new Promise((resolve) => app.server.close(resolve)));

test('coupons carry the new fields with defaults', async () => {
  const plain = await ok('POST', '/coupons', { code: 'PLAIN', type: 'fixed', value: 100 });
  assert.equal(plain.perCustomerLimit, null);
  assert.equal(plain.firstOrderOnly, false);
  const limited = await ok('POST', '/coupons', { code: 'LIMITED', type: 'fixed', value: 100, perCustomerLimit: 2, firstOrderOnly: true });
  assert.equal(limited.perCustomerLimit, 2);
  assert.equal(limited.firstOrderOnly, true);
  const read = await ok('GET', '/coupons/LIMITED');
  assert.equal(read.perCustomerLimit, 2);
  assert.equal(read.firstOrderOnly, true);
  const explicitNull = await ok('POST', '/coupons', { code: 'NULLLIMIT', type: 'fixed', value: 100, perCustomerLimit: null });
  assert.equal(explicitNull.perCustomerLimit, null);
  const listed = await ok('GET', '/coupons?limit=100');
  const plainListed = listed.items.find((c) => c.code === 'PLAIN');
  assert.equal(plainListed.perCustomerLimit, null);
  assert.equal(plainListed.firstOrderOnly, false);
});

test('invalid values are refused', async () => {
  for (const [extra, field] of [
    [{ perCustomerLimit: 0 }, 'perCustomerLimit'],
    [{ perCustomerLimit: 1.5 }, 'perCustomerLimit'],
    [{ perCustomerLimit: '2' }, 'perCustomerLimit'],
    [{ firstOrderOnly: 'yes' }, 'firstOrderOnly'],
  ]) {
    const res = await request('POST', '/coupons', { code: `BAD${field.length}${JSON.stringify(extra).length}`, type: 'fixed', value: 1, ...extra });
    assert.equal(res.status, 400, JSON.stringify(extra));
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.ok(res.body.error.details.some((d) => d.field === field), JSON.stringify(res.body));
  }
});

test('a customer can use a coupon up to perCustomerLimit times', async () => {
  await ok('POST', '/coupons', { code: 'TWICE', type: 'percent', value: 10, perCustomerLimit: 2 });
  const ada = await newCustomer();
  const bob = await newCustomer();
  await placed(ada, 'TWICE');
  await placed(ada, 'twice');
  await placed(ada);
  const third = await order(ada, 'TWICE');
  assert.equal(third.status, 422);
  assert.equal(third.body.error.code, 'COUPON_LIMIT_REACHED');
  await placed(bob, 'TWICE');
});

test('a refused order places nothing', async () => {
  await ok('POST', '/coupons', { code: 'ONCEONLY', type: 'fixed', value: 500, perCustomerLimit: 1 });
  const cy = await newCustomer();
  await placed(cy, 'ONCEONLY');
  const before = await reserved();
  const redeemed = (await ok('GET', '/coupons/ONCEONLY')).timesRedeemed;
  const refused = await order(cy, 'ONCEONLY');
  assert.equal(refused.status, 422);
  assert.equal(await reserved(), before);
  assert.equal((await ok('GET', '/coupons/ONCEONLY')).timesRedeemed, redeemed);
  const orders = await ok('GET', `/orders?customerId=${cy.id}`);
  assert.equal(orders.total, 1);
});

test('cancelled orders do not count, paid ones do', async () => {
  await ok('POST', '/coupons', { code: 'ONCE', type: 'fixed', value: 200, perCustomerLimit: 1 });
  const dee = await newCustomer();
  const first = await placed(dee, 'ONCE');
  await ok('POST', `/orders/${first.id}/cancel`);
  const second = await placed(dee, 'ONCE');
  await ok('POST', `/orders/${second.id}/pay`);
  const third = await order(dee, 'ONCE');
  assert.equal(third.status, 422);
  assert.equal(third.body.error.code, 'COUPON_LIMIT_REACHED');
});

test('first-order coupons only work for customers without orders', async () => {
  await ok('POST', '/coupons', { code: 'HELLO', type: 'percent', value: 20, firstOrderOnly: true });
  const eve = await newCustomer();
  await placed(eve, 'HELLO');
  const again = await order(eve, 'HELLO');
  assert.equal(again.status, 422);
  assert.equal(again.body.error.code, 'COUPON_FIRST_ORDER_ONLY');

  const fay = await newCustomer();
  const paid = await placed(fay);
  await ok('POST', `/orders/${paid.id}/pay`);
  const late = await order(fay, 'HELLO');
  assert.equal(late.status, 422);
  assert.equal(late.body.error.code, 'COUPON_FIRST_ORDER_ONLY');

  const gus = await newCustomer();
  const pending = await placed(gus);
  assert.equal((await order(gus, 'HELLO')).body.error.code, 'COUPON_FIRST_ORDER_ONLY');
  await ok('POST', `/orders/${pending.id}/cancel`);
  await placed(gus, 'HELLO');
});

test('preview applies the same rules when given a customer', async () => {
  await ok('POST', '/coupons', { code: 'PREVONCE', type: 'fixed', value: 300, perCustomerLimit: 1 });
  await ok('POST', '/coupons', { code: 'PREVFIRST', type: 'fixed', value: 300, firstOrderOnly: true });
  const hal = await newCustomer();

  const fresh = await preview('PREVONCE', { subtotalCents: 3000, customerId: hal.id });
  assert.equal(fresh.status, 200, JSON.stringify(fresh.body));
  assert.equal(fresh.body.code, 'PREVONCE');
  assert.equal(fresh.body.subtotalCents, 3000);
  assert.equal(fresh.body.discountCents, 300);
  assert.equal(fresh.body.totalCents, 2700);
  assert.equal((await preview('PREVFIRST', { subtotalCents: 3000, customerId: hal.id })).status, 200);

  await placed(hal, 'PREVONCE');
  const limit = await preview('PREVONCE', { subtotalCents: 3000, customerId: hal.id });
  assert.equal(limit.status, 422);
  assert.equal(limit.body.error.code, 'COUPON_LIMIT_REACHED');
  const first = await preview('PREVFIRST', { subtotalCents: 3000, customerId: hal.id });
  assert.equal(first.status, 422);
  assert.equal(first.body.error.code, 'COUPON_FIRST_ORDER_ONLY');

  const anonymous = await preview('PREVONCE', { subtotalCents: 3000 });
  assert.equal(anonymous.status, 200);
  assert.equal(anonymous.body.discountCents, 300);

  const unknown = await preview('PREVONCE', { subtotalCents: 3000, customerId: 'cus_999999' });
  assert.equal(unknown.status, 422);
  assert.equal(unknown.body.error.code, 'UNKNOWN_CUSTOMER');
});

test('existing coupon rules still apply', async () => {
  await ok('POST', '/coupons', { code: 'CAPPED', type: 'fixed', value: 100, maxRedemptions: 1, perCustomerLimit: 5 });
  const ivy = await newCustomer();
  const jon = await newCustomer();
  await placed(ivy, 'CAPPED');
  const exhausted = await order(jon, 'CAPPED');
  assert.equal(exhausted.status, 422);
  assert.equal(exhausted.body.error.code, 'COUPON_EXHAUSTED');
  await ok('POST', '/coupons', { code: 'BIGBASKET', type: 'fixed', value: 100, minSubtotalCents: 10_000, firstOrderOnly: true });
  const kim = await newCustomer();
  const small = await order(kim, 'BIGBASKET');
  assert.equal(small.body.error.code, 'COUPON_MIN_NOT_MET');
});
