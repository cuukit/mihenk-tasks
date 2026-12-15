import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decimal, percentOf } from '../../src/util/money.js';

test('decimal renders cents', () => {
  assert.equal(decimal(0), '0.00');
  assert.equal(decimal(5), '0.05');
  assert.equal(decimal(123456), '1234.56');
  assert.equal(decimal(-250), '-2.50');
});

test('percentOf rounds half up to the cent', () => {
  assert.equal(percentOf(2500, 800), 200);
  assert.equal(percentOf(5997, 800), 480);
  assert.equal(percentOf(1, 5000), 1);
});
