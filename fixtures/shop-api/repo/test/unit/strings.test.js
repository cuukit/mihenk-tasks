import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeWhitespace, slugify } from '../../src/util/strings.js';

test('slugify lower-cases and joins words with dashes', () => {
  assert.equal(slugify('Ethiopia Guji 250g'), 'ethiopia-guji-250g');
  assert.equal(slugify('  Brewing -- Gear!  '), 'brewing-gear');
});

test('normalizeWhitespace collapses runs of whitespace', () => {
  assert.equal(normalizeWhitespace('  a \n b\tc '), 'a b c');
});
