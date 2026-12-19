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

test('the README route table has PATCH /coupons/:code, documented with its fields, the 409 code and who may call it', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const part = endpointPart(readme, /PATCH \/coupons\/:code/);
  assert.ok(part.rows.length, 'no PATCH /coupons/:code row');
  for (const field of ['active', 'expiresAt', 'maxRedemptions', 'COUPON_LIMIT_BELOW_USE']) {
    assert.match(part.text, new RegExp(field), field);
  }
  assert.match(part.text, /admin/i);
});
