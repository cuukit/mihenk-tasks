// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const rows = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  .split('\n')
  .filter((l) => l.startsWith('|'));

test('the README POST /orders row lists giftMessage and its limit', () => {
  const line = rows.find((l) => /^\|\s*`POST \/orders`/.test(l));
  assert.ok(line, 'no POST /orders row');
  assert.match(line, /giftMessage/);
  assert.match(line, /200/);
});

test('the README GET /orders row lists the gift filter', () => {
  const line = rows.find((l) => /^\|\s*`GET \/orders`/.test(l));
  assert.ok(line, 'no GET /orders row');
  assert.match(line, /\bgift\b/);
});

test('the README route table has the gift message endpoint', () => {
  const line = rows.find((l) => /PATCH \/orders\/:id\/gift-message/.test(l));
  assert.ok(line, 'no PATCH /orders/:id/gift-message row');
  assert.match(line, /pending/);
});
