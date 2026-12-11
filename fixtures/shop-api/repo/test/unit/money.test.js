import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatCents, multiplyCents, percentOfCents, sumCents } from '../../src/pricing/money.js';

test('sumCents adds integer amounts', () => {
  assert.equal(sumCents([100, 250, 1]), 351);
  assert.equal(sumCents([]), 0);
});

test('multiplyCents multiplies by a quantity', () => {
  assert.equal(multiplyCents(1450, 3), 4350);
});

test('percentOfCents rounds half up', () => {
  assert.equal(percentOfCents(1000, 800), 80);
  assert.equal(percentOfCents(1, 5000), 1);
  assert.equal(percentOfCents(3, 5000), 2);
  assert.equal(percentOfCents(1234, 800), 99);
});

test('formatCents renders units and cents', () => {
  assert.equal(formatCents(1450), 'USD 14.50');
  assert.equal(formatCents(5, 'EUR'), 'EUR 0.05');
});
