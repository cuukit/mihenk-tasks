// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { start, STOREFRONT_KEY } from './support.js';

let ctx;
before(async () => {
  ctx = await start();
});
after(() => ctx.server.close());

const receipt = async (id) => (await ctx.server.request('GET', `/orders/${id}/receipt`, { key: STOREFRONT_KEY })).text;

test('the receipt ends with the gift message after a blank line', async () => {
  const placed = (await ctx.order({ giftMessage: 'Enjoy the mug!' })).body;
  // Whether the receipt ends with a newline is not part of the requirement.
  const lines = (await receipt(placed.id)).replace(/\n+$/, '').split('\n');
  assert.equal(lines.at(-1), 'Gift message: Enjoy the mug!');
  assert.equal(lines.at(-2), '');
  assert.match(lines.at(-3), /^Total /);
});

test('a receipt without a gift message is unchanged', async () => {
  const placed = (await ctx.order()).body;
  const text = await receipt(placed.id);
  assert.doesNotMatch(text, /Gift message/);
  assert.match(text.replace(/\n+$/, '').split('\n').at(-1), /^Total /);
});
