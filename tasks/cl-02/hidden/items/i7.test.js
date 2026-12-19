// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

// The part of a Markdown document about one endpoint: its table rows (by their first cell) plus any
// section whose heading names it. Documenting the details in either counts;
// leaving them out of both does not.
function endpointPart(doc, pattern) {
  const lines = doc.split("\n");
  const rows = lines.filter((l) => l.startsWith("|") && pattern.test(l.split("|")[1]?.trim() ?? ""));
  const section = [];
  let level = 0;
  for (const l of lines) {
    const h = /^(#{1,6})\s+(.*)$/.exec(l);
    if (h) {
      if (level && h[1].length <= level) level = 0;
      if (!level && pattern.test(h[2])) level = h[1].length;
    }
    if (level) section.push(l);
  }
  return { rows, text: [...rows, ...section].join("\n") };
}

test('docs/api.md lists the low-stock endpoint with its threshold and who may call it', () => {
  const part = endpointPart(read('docs/api.md'), /\/products\/low-stock|low[- ]stock/i);
  assert.ok(part.rows.some((l) => l.includes('/products/low-stock')), 'no /products/low-stock row in the endpoint table');
  assert.match(part.text, /threshold/);
  assert.match(part.text, /admin/i);
});

test('the README configuration table lists SHOP_LOW_STOCK_THRESHOLD and its default', () => {
  const part = endpointPart(read('README.md'), /SHOP_LOW_STOCK_THRESHOLD/);
  assert.ok(part.rows.length, 'no SHOP_LOW_STOCK_THRESHOLD row');
  assert.match(part.text, /\b5\b/);
});
