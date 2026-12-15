// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('the README route table has PATCH /coupons/:code with its fields and the 409 code', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const line = readme.split('\n').find((l) => l.startsWith('|') && /PATCH \/coupons\/:code/.test(l));
  assert.ok(line, 'no PATCH /coupons/:code row');
  for (const field of ['active', 'expiresAt', 'maxRedemptions', 'COUPON_LIMIT_BELOW_USE']) {
    assert.match(line, new RegExp(field), field);
  }
  assert.match(line, /admin/);
});
