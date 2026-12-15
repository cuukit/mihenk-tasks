// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('docs/api.md has a row for the customer summary with its fields', () => {
  const doc = readFileSync(new URL('../docs/api.md', import.meta.url), 'utf8');
  const line = doc.split('\n').find((l) => l.startsWith('|') && l.includes('/customers/'));
  assert.ok(line, 'no /customers/ row');
  for (const field of ['orderCount', 'totalSpentCents', 'lastOrderAt']) assert.match(line, new RegExp(field));
  assert.match(line, /admin/);
});
