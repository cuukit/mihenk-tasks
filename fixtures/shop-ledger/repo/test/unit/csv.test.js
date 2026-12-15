import assert from 'node:assert/strict';
import { test } from 'node:test';
import { csvField, toCsv } from '../../src/exports/ordersCsv.js';

test('quotes fields that need it', () => {
  assert.equal(csvField('plain'), 'plain');
  assert.equal(csvField('a,b'), '"a,b"');
  assert.equal(csvField('say "hi"'), '"say ""hi"""');
  assert.equal(csvField(null), '');
});

test('rows end with CRLF', () => {
  assert.equal(toCsv([['a', 1], ['b', 2]]), 'a,1\r\nb,2\r\n');
});
