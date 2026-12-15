// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCoupon, patch, preview, start } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

test('expiresAt can be set, moved and cleared with null', async () => {
  await createCoupon(server, { code: 'WINTER', expiresAt: '2026-12-31T23:59:59.000Z' });
  const past = await patch(server, 'WINTER', { expiresAt: '2026-02-01T00:00:00.000Z' });
  assert.equal(past.status, 200);
  assert.equal(past.body.expiresAt, '2026-02-01T00:00:00.000Z');
  assert.equal((await preview(server, 'WINTER')).body.error.code, 'COUPON_EXPIRED');

  const cleared = await patch(server, 'WINTER', { expiresAt: null });
  assert.equal(cleared.status, 200);
  assert.equal(cleared.body.expiresAt, null);
  assert.equal((await preview(server, 'WINTER')).status, 200);
});

test('expiresAt must be a date-time', async () => {
  await createCoupon(server, { code: 'BADDATE' });
  const res = await patch(server, 'BADDATE', { expiresAt: 'next week' });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
});
