// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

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

test('docs/api.md lists the customer summary with its fields and who may call it', () => {
  const doc = readFileSync(new URL('../docs/api.md', import.meta.url), 'utf8');
  const part = endpointPart(doc, /\/customers\/|customer summary/i);
  assert.ok(part.rows.some((l) => l.includes('/customers/')), 'no /customers/ row in the endpoint table');
  for (const field of ['orderCount', 'totalSpentCents', 'lastOrderAt']) assert.match(part.text, new RegExp(field), field);
  assert.match(part.text, /admin/i);
});
