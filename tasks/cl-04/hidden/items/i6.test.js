// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { anyPatch, createCoupon, patch, start, STOREFRONT_KEY } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

test('the storefront may not change a coupon', async () => {
  await createCoupon(server, { code: 'GUARD' });
  for (const body of [{ active: false }, { expiresAt: null }, { maxRedemptions: null }]) {
    const res = await patch(server, 'GUARD', body, STOREFRONT_KEY);
    assert.equal(res.status, 403, JSON.stringify(body));
  }
  const { res } = await anyPatch(server, 'GUARD');
  assert.equal(res.status, 200);
});
