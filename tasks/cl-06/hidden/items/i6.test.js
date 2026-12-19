// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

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

test('the README documents giftMessage and its limit for POST /orders', () => {
  const part = endpointPart(readme, /^`?POST \/orders`?(\s|$|\||,)/);
  assert.ok(part.rows.length, 'no POST /orders row');
  assert.match(part.text, /giftMessage/);
  assert.match(part.text, /200/);
});

test('the README documents the gift filter of GET /orders', () => {
  const part = endpointPart(readme, /^`?GET \/orders`?(\s|$|\||,|\?)/);
  assert.ok(part.rows.length, 'no GET /orders row');
  assert.match(part.text, /\bgift\b/);
});

test('the README route table has the gift message endpoint, for pending orders only', () => {
  const part = endpointPart(readme, /PATCH \/orders\/:id\/gift-message/);
  assert.ok(part.rows.length, 'no PATCH /orders/:id/gift-message row');
  assert.match(part.text, /pending/);
});
