// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { start, STOREFRONT_KEY } from './support.js';

let ctx;
before(async () => {
  ctx = await start();
});
after(() => ctx.server.close());

const change = (id, body) => ctx.server.request('PATCH', `/orders/${id}/gift-message`, { key: STOREFRONT_KEY, body });

test('a pending order\'s gift message can be added, changed and removed', async () => {
  const placed = (await ctx.order()).body;
  const added = await change(placed.id, { giftMessage: 'Congratulations!' });
  assert.equal(added.status, 200);
  assert.equal(added.body.giftMessage, 'Congratulations!');
  assert.equal(added.body.totalCents, placed.totalCents);

  const changed = await change(placed.id, { giftMessage: 'Congratulations, both of you!' });
  assert.equal(changed.body.giftMessage, 'Congratulations, both of you!');
  const read = await ctx.server.request('GET', `/orders/${placed.id}`, { key: STOREFRONT_KEY });
  assert.equal(read.body.giftMessage, 'Congratulations, both of you!');

  const removed = await change(placed.id, { giftMessage: null });
  assert.equal(removed.status, 200);
  assert.equal(removed.body.giftMessage, null);
});

test('once the order is paid the gift message can no longer change', async () => {
  const placed = (await ctx.order({ giftMessage: 'Cheers' })).body;
  await ctx.server.request('POST', `/orders/${placed.id}/pay`, { key: STOREFRONT_KEY });
  const res = await change(placed.id, { giftMessage: 'Too late' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'INVALID_STATE');
  const read = await ctx.server.request('GET', `/orders/${placed.id}`, { key: STOREFRONT_KEY });
  assert.equal(read.body.giftMessage, 'Cheers');
});

test('an unknown order is a 404', async () => {
  const res = await change('ord_999999', { giftMessage: 'Hello' });
  assert.equal(res.status, 404);
});
