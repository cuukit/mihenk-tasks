// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCoupon, patch, redeem, start } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

test('maxRedemptions can be raised, lowered and cleared with null', async () => {
  await createCoupon(server, { code: 'LIMIT', maxRedemptions: 10 });
  const raised = await patch(server, 'LIMIT', { maxRedemptions: 50 });
  assert.equal(raised.status, 200);
  assert.equal(raised.body.maxRedemptions, 50);
  const cleared = await patch(server, 'LIMIT', { maxRedemptions: null });
  assert.equal(cleared.status, 200);
  assert.equal(cleared.body.maxRedemptions, null);
});

test('a limit below the redemptions already made is a 409 COUPON_LIMIT_BELOW_USE', async () => {
  await createCoupon(server, { code: 'USED', maxRedemptions: 10 });
  await redeem(server, 'USED', 4);

  const below = await patch(server, 'USED', { maxRedemptions: 3 });
  assert.equal(below.status, 409);
  assert.equal(below.body.error.code, 'COUPON_LIMIT_BELOW_USE');
  assert.equal((await server.request('GET', '/coupons/USED')).body.maxRedemptions, 10);

  const equal = await patch(server, 'USED', { maxRedemptions: 4 });
  assert.equal(equal.status, 200);
});
