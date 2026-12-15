// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { start, STOREFRONT_KEY } from './support.js';

let ctx;
before(async () => {
  ctx = await start();
});
after(() => ctx.server.close());

test('GET /orders?gift=true lists orders with a gift message, gift=false the others', async () => {
  const gift = (await ctx.order({ giftMessage: 'For you' })).body;
  const plain = (await ctx.order()).body;
  const ids = async (q) => (await ctx.server.request('GET', `/orders?${q}`)).body.items.map((o) => o.id);
  assert.deepEqual(await ids('gift=true'), [gift.id]);
  assert.deepEqual(await ids('gift=false'), [plain.id]);
  assert.deepEqual((await ids('')).sort(), [gift.id, plain.id].sort());
});

test('gift must be true or false', async () => {
  const res = await ctx.server.request('GET', '/orders?gift=yes');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  assert.ok(res.body.error.details.some((d) => d.field === 'gift'));
});
