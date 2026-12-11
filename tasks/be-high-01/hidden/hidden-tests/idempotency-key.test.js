// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';

const KEY_A = 'key-a-hidden';
const KEY_B = 'key-b-hidden';
const ADMIN = 'admin-hidden';
const HOUR = 60 * 60 * 1000;

let app;
let base;
let now = Date.parse('2026-05-01T12:00:00.000Z');
let customer;
let catId;
let productSeq = 0;

async function request(method, path, { body, key = KEY_A, idem, raw } = {}) {
  const headers = { 'x-api-key': key };
  if (body !== undefined || raw !== undefined) headers['content-type'] = 'application/json';
  if (idem !== undefined) headers['idempotency-key'] = idem;
  const res = await fetch(base + path, { method, headers, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)) });
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : undefined };
}

async function ok(method, path, options) {
  const res = await request(method, path, { key: ADMIN, ...options });
  assert.ok(res.status < 300, `${method} ${path} -> ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

async function newProduct(stock = 10) {
  productSeq += 1;
  return ok('POST', '/products', {
    body: { sku: `IDEM-${productSeq}`, name: `Product ${productSeq}`, priceCents: 1500, categoryId: catId, initialStock: stock },
  });
}

const stockOf = async (product) => (await ok('GET', `/inventory/${product.id}`)).reserved;
const ordersFor = async (product) =>
  (await ok('GET', `/orders?customerId=${customer.id}&limit=100`)).items.filter((o) => o.items.some((l) => l.productId === product.id));
const replayed = (res) => res.headers.get('idempotent-replayed');

before(async () => {
  app = createApp({
    seed: false,
    clock: { now: () => new Date(now) },
    config: {
      apiKeys: {
        [KEY_A]: { clientId: 'shop-a', role: 'storefront' },
        [KEY_B]: { clientId: 'shop-b', role: 'storefront' },
        [ADMIN]: { clientId: 'ops', role: 'admin' },
      },
    },
  });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.server.address().port}`;
  catId = (await ok('POST', '/categories', { body: { name: 'Coffee' } })).id;
  customer = await ok('POST', '/customers', { body: { name: 'Retry Ron', email: 'ron@example.com' } });
});

after(() => new Promise((resolve) => app.server.close(resolve)));

test('a retried request returns the first response and places nothing new', async () => {
  const product = await newProduct();
  await ok('POST', '/coupons', { body: { code: 'IDEM10', type: 'percent', value: 10 } });
  const body = { customerId: customer.id, items: [{ productId: product.id, quantity: 2 }], couponCode: 'IDEM10' };

  const first = await request('POST', '/orders', { body, idem: 'checkout-1' });
  assert.equal(first.status, 201, JSON.stringify(first.body));
  assert.notEqual(replayed(first), 'true');

  now += 5000;
  const second = await request('POST', '/orders', { body, idem: 'checkout-1' });
  assert.equal(second.status, 201);
  assert.deepEqual(second.body, first.body);
  assert.equal(replayed(second), 'true');

  assert.equal((await ordersFor(product)).length, 1);
  assert.equal(await stockOf(product), 2);
  assert.equal((await ok('GET', '/coupons/IDEM10')).timesRedeemed, 1);
});

test('the replay is the original response even after the order changed', async () => {
  const product = await newProduct();
  const body = { customerId: customer.id, items: [{ productId: product.id, quantity: 1 }] };
  const first = await request('POST', '/orders', { body, idem: 'checkout-cancelled' });
  assert.equal(first.status, 201);
  await ok('POST', `/orders/${first.body.id}/cancel`);
  const again = await request('POST', '/orders', { body, idem: 'checkout-cancelled' });
  assert.equal(again.status, 201);
  assert.deepEqual(again.body, first.body);
  assert.equal(again.body.status, 'pending');
  assert.equal(replayed(again), 'true');
  assert.equal((await ordersFor(product)).length, 1);
});

test('key order and whitespace in the body do not matter', async () => {
  const product = await newProduct();
  const first = await request('POST', '/orders', {
    raw: JSON.stringify({ customerId: customer.id, items: [{ productId: product.id, quantity: 3 }] }),
    idem: 'checkout-reordered',
  });
  assert.equal(first.status, 201);
  const again = await request('POST', '/orders', {
    raw: `{ "items": [ { "quantity": 3, "productId": "${product.id}" } ],\n  "customerId": "${customer.id}" }`,
    idem: 'checkout-reordered',
  });
  assert.equal(again.status, 201, JSON.stringify(again.body));
  assert.equal(again.body.id, first.body.id);
  assert.equal(replayed(again), 'true');
  assert.equal(await stockOf(product), 3);
});

test('the same key with a different body is refused', async () => {
  const product = await newProduct();
  const first = await request('POST', '/orders', {
    body: { customerId: customer.id, items: [{ productId: product.id, quantity: 1 }] },
    idem: 'checkout-changed',
  });
  assert.equal(first.status, 201);
  const changed = await request('POST', '/orders', {
    body: { customerId: customer.id, items: [{ productId: product.id, quantity: 4 }] },
    idem: 'checkout-changed',
  });
  assert.equal(changed.status, 422);
  assert.equal(changed.body.error.code, 'IDEMPOTENCY_KEY_REUSED');
  assert.equal((await ordersFor(product)).length, 1);
  assert.equal(await stockOf(product), 1);
});

test('keys belong to the API client', async () => {
  const product = await newProduct();
  const body = { customerId: customer.id, items: [{ productId: product.id, quantity: 1 }] };
  const fromA = await request('POST', '/orders', { body, idem: 'shared-key', key: KEY_A });
  const fromB = await request('POST', '/orders', { body, idem: 'shared-key', key: KEY_B });
  assert.equal(fromA.status, 201);
  assert.equal(fromB.status, 201);
  assert.notEqual(fromB.body.id, fromA.body.id);
  assert.notEqual(replayed(fromB), 'true');
  const otherBody = await request('POST', '/orders', {
    body: { customerId: customer.id, items: [{ productId: product.id, quantity: 2 }] },
    idem: 'shared-key-2',
    key: KEY_B,
  });
  assert.equal(otherBody.status, 201);
  assert.equal((await ordersFor(product)).length, 3);
});

test('failed requests are not remembered', async () => {
  const product = await newProduct(1);
  const body = { customerId: customer.id, items: [{ productId: product.id, quantity: 2 }] };
  const short = await request('POST', '/orders', { body, idem: 'checkout-short' });
  assert.equal(short.status, 409);
  await ok('PUT', `/inventory/${product.id}`, { body: { onHand: 5 } });
  const retry = await request('POST', '/orders', { body, idem: 'checkout-short' });
  assert.equal(retry.status, 201, JSON.stringify(retry.body));
  assert.notEqual(replayed(retry), 'true');

  const invalid = await request('POST', '/orders', {
    body: { customerId: customer.id, items: [{ productId: product.id, quantity: 0 }] },
    idem: 'checkout-invalid',
  });
  assert.equal(invalid.status, 400);
  const corrected = await request('POST', '/orders', {
    body: { customerId: customer.id, items: [{ productId: product.id, quantity: 1 }] },
    idem: 'checkout-invalid',
  });
  assert.equal(corrected.status, 201, JSON.stringify(corrected.body));
  assert.equal((await ordersFor(product)).length, 2);
});

test('keys are remembered for 24 hours', async () => {
  const product = await newProduct();
  const body = { customerId: customer.id, items: [{ productId: product.id, quantity: 1 }] };
  const first = await request('POST', '/orders', { body, idem: 'checkout-ttl' });
  assert.equal(first.status, 201);
  now += 24 * HOUR - 1000;
  const within = await request('POST', '/orders', { body, idem: 'checkout-ttl' });
  assert.equal(within.body.id, first.body.id);
  assert.equal(replayed(within), 'true');
  now += 2000;
  const expired = await request('POST', '/orders', { body, idem: 'checkout-ttl' });
  assert.equal(expired.status, 201);
  assert.notEqual(expired.body.id, first.body.id);
  assert.notEqual(replayed(expired), 'true');
  assert.equal((await ordersFor(product)).length, 2);
});

test('malformed keys are refused', async () => {
  const product = await newProduct();
  const body = { customerId: customer.id, items: [{ productId: product.id, quantity: 1 }] };
  for (const idem of ['x'.repeat(256), 'has space', 'tab\there']) {
    const res = await request('POST', '/orders', { body, idem });
    assert.equal(res.status, 400, idem);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.ok(res.body.error.details.some((d) => d.field === 'Idempotency-Key'), JSON.stringify(res.body));
  }
  assert.equal((await ordersFor(product)).length, 0);
  const longest = await request('POST', '/orders', { body, idem: `${'k'.repeat(254)}~` });
  assert.equal(longest.status, 201);
});

test('without the header nothing changes', async () => {
  const product = await newProduct();
  const body = { customerId: customer.id, items: [{ productId: product.id, quantity: 1 }] };
  const one = await request('POST', '/orders', { body });
  const two = await request('POST', '/orders', { body });
  assert.equal(one.status, 201);
  assert.equal(two.status, 201);
  assert.notEqual(one.body.id, two.body.id);
  assert.notEqual(replayed(two), 'true');
  assert.equal(await stockOf(product), 2);
});
