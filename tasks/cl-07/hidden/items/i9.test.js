// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// The endpoint is documented either in its route table row or in a section
// of the README about it; either one must name the role and the field.
function documentation(readme) {
  const lines = readme.split('\n');
  const mentions = /PATCH \/categories\/:id/;
  const row = lines.find((l) => l.startsWith('|') && mentions.test(l));
  const sections = [];
  let current = [];
  for (const line of lines) {
    if (/^#{1,6} /.test(line)) {
      sections.push(current.join('\n'));
      current = [];
    }
    current.push(line);
  }
  sections.push(current.join('\n'));
  const prose = sections.filter((s) => mentions.test(s.split('\n').filter((l) => !l.startsWith('|')).join('\n')));
  return { row, prose };
}

test('the README documents PATCH /categories/:id with its role and its field', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const { row, prose } = documentation(readme);
  const ok = (text) => /\badmin\b/i.test(text) && /\bactive\b/.test(text);
  assert.ok(row || prose.length > 0, 'PATCH /categories/:id is not in the README');
  assert.ok((row && ok(row)) || prose.some(ok), 'the README names PATCH /categories/:id but not its role (admin) and its field (active)');
});
