// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const doc = readFileSync(new URL('../docs/api.md', import.meta.url), 'utf8');
const rows = doc.split('\n').filter((line) => line.startsWith('|'));

// The text of a section: from its heading to the next heading of any level.
function section(title) {
  const lines = doc.split('\n');
  const start = lines.findIndex((l) => /^#+\s/.test(l) && l.toLowerCase().includes(title.toLowerCase()));
  if (start === -1) return '';
  const end = lines.findIndex((l, i) => i > start && /^#+\s/.test(l));
  return lines.slice(start, end === -1 ? undefined : end).join('\n');
}

for (const [method, path] of [
  ['POST', '/products/:id/stock/adjustments'],
  ['GET', '/products/:id/stock/adjustments'],
  ['POST', '/orders/:id/returns'],
]) {
  test(`the endpoint table has a row for ${method} ${path}, for admin`, () => {
    const line = rows.find((l) => l.includes(`${method} ${path}`));
    assert.ok(line, `no row for ${method} ${path}`);
    assert.match(line, /admin/);
  });
}

test('the Finance export section lists the returned_items column', () => {
  assert.match(section('Finance export'), /returned_items/);
});
