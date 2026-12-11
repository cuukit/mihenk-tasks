import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
});
after(() => server.close());

const preview = (code, subtotalCents) =>
  server.request('POST', `/coupons/${code}/preview`, { key: STOREFRONT_KEY, body: { subtotalCents } });

test('creates coupons with upper-case codes and defaults', async () => {
  const res = await server.request('POST', '/coupons', { body: { code: 'spring', type: 'percent', value: 15 } });
  assert.equal(res.status, 201);
  assert.equal(res.body.code, 'SPRING');
  assert.equal(res.body.minSubtotalCents, 0);
  assert.equal(res.body.maxRedemptions, null);
  assert.equal(res.body.timesRedeemed, 0);
});

test('validates coupons', async () => {
  const badType = await server.request('POST', '/coupons', { body: { code: 'X', type: 'bogus', value: 1 } });
  assert.equal(badType.status, 400);
  const tooMuch = await server.request('POST', '/coupons', { body: { code: 'Y', type: 'percent', value: 120 } });
  assert.equal(tooMuch.status, 400);
  assert.equal(tooMuch.body.error.details[0].field, 'value');
  await server.request('POST', '/coupons', { body: { code: 'DUP', type: 'fixed', value: 100 } });
  const dup = await server.request('POST', '/coupons', { body: { code: 'dup', type: 'fixed', value: 100 } });
  assert.equal(dup.status, 409);
});

test('previews percent discounts, rounding down', async () => {
  await server.request('POST', '/coupons', { body: { code: 'P15', type: 'percent', value: 15 } });
  const res = await preview('P15', 1999);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { code: 'P15', subtotalCents: 1999, discountCents: 299, totalCents: 1700 });
});

test('previews fixed discounts, never below zero', async () => {
  await server.request('POST', '/coupons', { body: { code: 'F5', type: 'fixed', value: 500 } });
  assert.equal((await preview('F5', 2000)).body.discountCents, 500);
  assert.equal((await preview('F5', 300)).body.discountCents, 300);
});

test('preview explains why a coupon cannot be used', async () => {
  await server.request('POST', '/coupons', {
    body: { code: 'OLD', type: 'fixed', value: 100, expiresAt: '2026-02-01T00:00:00Z' },
  });
  const expired = await preview('OLD', 1000);
  assert.equal(expired.status, 422);
  assert.equal(expired.body.error.code, 'COUPON_EXPIRED');
  await server.request('POST', '/coupons', { body: { code: 'BIG', type: 'fixed', value: 100, minSubtotalCents: 5000 } });
  assert.equal((await preview('BIG', 4999)).body.error.code, 'COUPON_MIN_NOT_MET');
  assert.equal((await preview('MISSING', 100)).status, 404);
});

test('listing coupons is admin only', async () => {
  assert.equal((await server.request('GET', '/coupons', { key: STOREFRONT_KEY })).status, 403);
  const res = await server.request('GET', '/coupons');
  assert.equal(res.status, 200);
  const codes = res.body.items.map((c) => c.code);
  assert.deepEqual(codes, [...codes].sort());
});
