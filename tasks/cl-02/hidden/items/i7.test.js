// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const rows = (text) => text.split('\n').filter((line) => line.startsWith('|'));

test('docs/api.md has a row for the low-stock endpoint', () => {
  const line = rows(read('docs/api.md')).find((l) => l.includes('/products/low-stock'));
  assert.ok(line, 'no /products/low-stock row');
  assert.match(line, /threshold/);
  assert.match(line, /admin/);
});

test('the README configuration table lists SHOP_LOW_STOCK_THRESHOLD and its default', () => {
  const line = rows(read('README.md')).find((l) => l.includes('SHOP_LOW_STOCK_THRESHOLD'));
  assert.ok(line, 'no SHOP_LOW_STOCK_THRESHOLD row');
  assert.match(line, /\b5\b/);
});
