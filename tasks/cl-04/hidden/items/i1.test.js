// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCoupon, patch, preview, start } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

test('active can be switched off and back on', async () => {
  await createCoupon(server, { code: 'PAUSE' });
  const off = await patch(server, 'PAUSE', { active: false });
  assert.equal(off.status, 200);
  assert.equal(off.body.active, false);
  assert.equal((await preview(server, 'PAUSE')).body.error.code, 'COUPON_INACTIVE');

  const on = await patch(server, 'PAUSE', { active: true });
  assert.equal(on.status, 200);
  assert.equal(on.body.active, true);
  assert.equal((await preview(server, 'PAUSE')).status, 200);
});

test('active must be a boolean', async () => {
  await createCoupon(server, { code: 'BOOL' });
  const res = await patch(server, 'BOOL', { active: 'no' });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
});
