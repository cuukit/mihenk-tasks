// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { anyPatch, createCoupon, start } from './support.js';

let server;
before(async () => {
  server = await start();
});
after(() => server.close());

test('each change is in the audit history as coupon.updated, with the fields it changed', async () => {
  await createCoupon(server, { code: 'AUDITED' });
  const { body } = await anyPatch(server, 'AUDITED');
  const res = await server.request('GET', '/audit?type=coupon.updated');
  assert.equal(res.status, 200);
  assert.equal(res.body.items.length, 1);
  const [entry] = res.body.items;
  assert.equal(entry.subjectId, 'AUDITED');
  assert.deepEqual(entry.data, body);
});
