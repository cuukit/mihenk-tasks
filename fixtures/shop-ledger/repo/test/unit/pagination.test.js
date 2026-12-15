import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paginate, parsePagination } from '../../src/util/pagination.js';

const limits = { defaultLimit: 2, maxLimit: 5 };

test('defaults and bounds', () => {
  assert.deepEqual(parsePagination({}, limits), { page: 1, limit: 2 });
  assert.throws(() => parsePagination({ limit: '6' }, limits), { code: 'VALIDATION_ERROR' });
  assert.throws(() => parsePagination({ page: '0' }, limits), { code: 'VALIDATION_ERROR' });
});

test('slices a page', () => {
  const page = paginate([1, 2, 3], { page: 2, limit: 2 });
  assert.deepEqual(page, { items: [3], page: 2, limit: 2, total: 3, hasMore: false });
});
