// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const doc = readFileSync(new URL('../docs/api.md', import.meta.url), 'utf8');
const rows = doc.split('\n').filter((line) => line.startsWith('|'));
const row = (pattern) => rows.find((line) => pattern.test(line));

test('the GET /orders row of docs/api.md lists the new parameters', () => {
  const line = row(/^\|\s*`?GET \/orders(\?|`|\s|\|)/);
  assert.ok(line, 'no GET /orders row');
  for (const name of ['from', 'to', 'sku', 'sort']) {
    assert.match(line, new RegExp(`\\b${name}\\b`), `GET /orders row does not mention ${name}`);
  }
  assert.match(line, /oldest/);
});

test('the export row of docs/api.md mentions from and to', () => {
  const line = row(/\/exports\/orders\.csv/);
  assert.ok(line, 'no export row');
  assert.match(line, /\bfrom\b/);
  assert.match(line, /\bto\b/);
});
