import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeTotals } from '../../src/pricing/cart.js';

const pricing = { taxRateBps: 800, shippingFlatCents: 499, freeShippingOverCents: 5000 };

test('small orders pay flat shipping and tax on merchandise only', () => {
  const totals = computeTotals({ lines: [{ unitPriceCents: 1450, quantity: 2 }] }, pricing);
  assert.deepEqual(totals, {
    subtotalCents: 2900,
    discountCents: 0,
    shippingCents: 499,
    taxCents: 232,
    totalCents: 2900 + 499 + 232,
  });
});

test('shipping is free from the threshold on, after the discount', () => {
  const lines = [{ unitPriceCents: 2600, quantity: 2 }];
  assert.equal(computeTotals({ lines }, pricing).shippingCents, 0);
  assert.equal(computeTotals({ lines, discountCents: 300 }, pricing).shippingCents, 499);
});

test('tax is computed on the discounted amount', () => {
  const totals = computeTotals({ lines: [{ unitPriceCents: 1000, quantity: 1 }], discountCents: 100 }, pricing);
  assert.equal(totals.taxCents, 72);
  assert.equal(totals.totalCents, 900 + 499 + 72);
});
