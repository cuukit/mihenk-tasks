// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { start, STOREFRONT_KEY } from './support.js';

let ctx;
before(async () => {
  ctx = await start();
});
after(() => ctx.server.close());

test('surrounding spaces are trimmed', async () => {
  const placed = await ctx.order({ giftMessage: '  With love, Mum  \n' });
  assert.equal(placed.status, 201);
  assert.equal(placed.body.giftMessage, 'With love, Mum');
});

test('a blank message counts as none', async () => {
  for (const blank of ['', '   ', '\n\t']) {
    const placed = await ctx.order({ giftMessage: blank });
    assert.equal(placed.status, 201, JSON.stringify(blank));
    assert.equal(placed.body.giftMessage, null, JSON.stringify(blank));
  }
});
