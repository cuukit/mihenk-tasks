import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyPerks, perkErrors } from '../../src/loyalty/perks.js';
import { pointsFor, tierFor } from '../../src/loyalty/tiers.js';

const tiers = [
  { name: 'gold', minPoints: 1500, perks: { freeShippingOverCents: 2500 } },
  { name: 'silver', minPoints: 500, perks: { freeShippingOverCents: 4000 } },
];

test('tierFor picks the highest tier reached, whatever the order of the list', () => {
  assert.equal(tierFor(0, tiers), null);
  assert.equal(tierFor(499, tiers), null);
  assert.equal(tierFor(500, tiers).name, 'silver');
  assert.equal(tierFor(1499, tiers).name, 'silver');
  assert.equal(tierFor(1500, tiers).name, 'gold');
  assert.equal(tierFor(10, []), null);
});

test('pointsFor counts whole dollars of merchandise after the discount', () => {
  assert.equal(pointsFor({ subtotalCents: 2999, discountCents: 0 }), 29);
  assert.equal(pointsFor({ subtotalCents: 5000, discountCents: 1250 }), 37);
  assert.equal(pointsFor({ subtotalCents: 500, discountCents: 500 }), 0);
});

test('applyPerks overrides pricing settings with the perks', () => {
  const pricing = { taxRateBps: 800, shippingFlatCents: 499, freeShippingOverCents: 5000 };
  assert.deepEqual(applyPerks(pricing, { freeShippingOverCents: 2500 }), {
    taxRateBps: 800,
    shippingFlatCents: 499,
    freeShippingOverCents: 2500,
  });
  assert.deepEqual(applyPerks({ ...pricing }, undefined), pricing);
});

test('perkErrors accepts only shipping settings in cents', () => {
  assert.deepEqual(perkErrors({ freeShippingOverCents: 2500, shippingFlatCents: 0 }), []);
  assert.deepEqual(perkErrors(undefined), []);
  assert.equal(perkErrors({ taxRateBps: 0 }).length, 1);
  assert.equal(perkErrors({ freeShippingOverCents: 25.5 }).length, 1);
});
