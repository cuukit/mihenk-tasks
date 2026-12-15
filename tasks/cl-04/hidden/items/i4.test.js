// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { anyPatch, createCoupon, start } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

test('a change records updatedAt', async () => {
  await createCoupon(server, { code: 'STAMP' });
  server.clock.advance(90_000);
  const { res } = await anyPatch(server, 'STAMP');
  assert.equal(res.body.updatedAt, '2026-03-01T10:01:30.000Z');
  const read = await server.request('GET', '/coupons/STAMP');
  assert.equal(read.body.updatedAt, '2026-03-01T10:01:30.000Z');
});
