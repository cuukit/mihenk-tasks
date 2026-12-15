// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { start, STOREFRONT_KEY } from './support.js';

let ctx;
before(async () => {
  ctx = await start();
});
after(() => ctx.server.close());

test('a message over 200 characters is refused, and nothing is placed', async () => {
  const before = (await ctx.server.request('GET', '/orders')).body.total;
  const res = await ctx.order({ giftMessage: 'x'.repeat(201) });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  assert.ok(res.body.error.details.some((d) => d.field === 'giftMessage'));
  assert.equal((await ctx.server.request('GET', '/orders')).body.total, before);
});

test('exactly 200 characters is accepted', async () => {
  const res = await ctx.order({ giftMessage: 'y'.repeat(200) });
  assert.equal(res.status, 201);
});

test('a gift message must be text', async () => {
  const res = await ctx.order({ giftMessage: 42 });
  assert.equal(res.status, 400);
});
