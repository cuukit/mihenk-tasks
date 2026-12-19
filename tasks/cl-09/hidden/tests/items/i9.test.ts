// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');
const rows = readme.split('\n').filter((line) => line.startsWith('|'));

// The text of a section: from its heading to the next heading of any level.
function section(title: string): string {
  const lines = readme.split('\n');
  const start = lines.findIndex((line) => /^#+\s/.test(line) && line.toLowerCase().includes(title.toLowerCase()));
  if (start === -1) return '';
  const end = lines.findIndex((line, i) => i > start && /^#+\s/.test(line));
  return lines.slice(start, end === -1 ? undefined : end).join('\n');
}

describe('the README', () => {
  it('lists the PATCH route of a time entry in the route table', () => {
    expect(rows.some((line) => line.includes('PATCH /api/tickets/:id/time/:entryId'))).toBe(true);
  });

  it('documents the billable field with logging time or in Time and billing', () => {
    const postRow = rows.find((line) => line.includes('POST /api/tickets/:id/time')) ?? '';
    const documented = /\bbillable\b/.test(postRow) || /\bbillable\b/.test(section('Time and billing'));
    expect(documented).toBe(true);
  });
});
