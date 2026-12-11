import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ValidationError } from '../../src/http/errors.js';
import { paginate, parsePagination } from '../../src/util/pagination.js';

const limits = { defaultLimit: 20, maxLimit: 100 };
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

test('parsePagination applies defaults', () => {
  assert.deepEqual(parsePagination({}, limits), { page: 1, limit: 20 });
});

test('parsePagination reads numbers from strings', () => {
  assert.deepEqual(parsePagination({ page: '3', limit: '5' }, limits), { page: 3, limit: 5 });
});

test('parsePagination rejects bad values with field details', () => {
  assert.throws(
    () => parsePagination({ page: '0', limit: '101' }, limits),
    (err) => {
      assert.ok(err instanceof ValidationError);
      assert.deepEqual(
        err.details.map((d) => d.field),
        ['page', 'limit'],
      );
      return true;
    },
  );
  assert.throws(() => parsePagination({ limit: 'abc' }, limits), ValidationError);
});

test('paginate returns the first page', () => {
  const result = paginate(range(25), { page: 1, limit: 10 });
  assert.deepEqual(result.items, range(10));
  assert.equal(result.total, 25);
  assert.equal(result.hasMore, true);
});

test('paginate returns a partial last page', () => {
  const result = paginate(range(25), { page: 3, limit: 10 });
  assert.deepEqual(result.items, [21, 22, 23, 24, 25]);
  assert.equal(result.hasMore, false);
});

test('paginate past the end is empty', () => {
  const result = paginate(range(5), { page: 4, limit: 10 });
  assert.deepEqual(result.items, []);
  assert.equal(result.hasMore, false);
});
